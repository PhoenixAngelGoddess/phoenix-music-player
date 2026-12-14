"""
Phoenix Music Player —— musicdl 本地搜索服务（sidecar）

本文件是 Phoenix Studio 的自有代码（MIT），通过独立进程调用上游 musicdl
（https://github.com/CharlesPikachu/musicdl，PolyForm Noncommercial 1.0.0），
仅用于非商业的个人使用场景。upstream 的接口变更由上游维护，我们只做适配层。

启动：
    python server.py --port 34115
接口：
    GET /health
    GET /search?keyword=xxx&limit=10&sources=QQMusicClient,KuwoMusicClient
    GET /download?index=0            # 索引来自上一次 /search 结果

稳定性策略：上游各平台偶发无限等待且 requests 未设超时，因此每个音源在独立线程里
查询，主线程最多等 SOURCE_TIMEOUT 秒；超时的音源本次丢弃，连续超时两次后本进程内
不再尝试，保证搜索请求总能在有限时间内返回。
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import threading
import time
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

DEFAULT_SOURCES = [
    'QQMusicClient',
    'KuwoMusicClient',
    'NeteaseMusicClient',
    'MiguMusicClient',
    'QianqianMusicClient',
]

SOURCE_TIMEOUT = 12          # 单次搜索等待上限（秒）
SOURCE_MAX_TIMEOUTS = 2      # 连续超时多少次后停用该音源

_cache: list = []
_cache_lock = threading.Lock()
_clients: dict = {}
_clients_lock = threading.Lock()
_search_lock = threading.Lock()
_timeout_counts: dict = {}
_disabled: set = set()


def get_client(source: str):
    with _clients_lock:
        client = _clients.get(source)
        if client is None:
            from musicdl.musicdl import MusicClient  # 延迟导入，便于 /health 在缺依赖时也能返回原因

            work_dir = os.path.join(os.path.dirname(os.path.abspath(sys.argv[0])), 'downloads')
            client = MusicClient(
                music_sources=[source],
                init_music_clients_cfg={
                    source: {'search_size_per_source': 5, 'work_dir': work_dir},
                },
            )
            _clients[source] = client
        return client


def search_one(source: str, keyword: str, out: dict):
    try:
        client = get_client(source)
        raw = client.search(keyword)
        out[source] = [song for songs in raw.values() for song in songs]
    except Exception as exc:  # 交给主线程记录
        out[source] = exc


def serialize(song, index: int) -> dict:
    return {
        'index': index,
        'source': getattr(song, 'source', None),
        'name': getattr(song, 'song_name', None),
        'singers': getattr(song, 'singers', None),
        'album': getattr(song, 'album', None),
        'ext': getattr(song, 'ext', None),
        'duration': getattr(song, 'duration', None),
        'bitrate': getattr(song, 'bitrate', None),
        'file_size': getattr(song, 'file_size', None),
        'cover': getattr(song, 'cover_url', None),
        'has_url': bool(getattr(song, 'with_valid_download_url', False)),
    }


class Handler(BaseHTTPRequestHandler):
    server_version = 'PhoenixMusicdl/1.2'

    def _json(self, payload: dict, code: int = 200):
        body = json.dumps(payload, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt, *args):
        pass

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', '*')
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        query = parse_qs(parsed.query)
        try:
            if parsed.path == '/health':
                return self._json({
                    'ok': True,
                    'service': 'musicdl',
                    'sources': [s for s in DEFAULT_SOURCES if s not in _disabled],
                    'disabled': sorted(_disabled),
                })
            if parsed.path == '/search':
                keyword = (query.get('keyword') or [''])[0].strip()
                if not keyword:
                    return self._json({'ok': False, 'error': 'keyword required'}, 400)
                limit = max(1, min(100, int((query.get('limit') or ['10'])[0])))
                raw_sources = (query.get('sources') or [''])[0]
                sources = [s.strip() for s in raw_sources.split(',') if s.strip()] or DEFAULT_SOURCES
                return self._handle_search(keyword, limit, sources)
            if parsed.path == '/download':
                index = int((query.get('index') or ['0'])[0])
                with _cache_lock:
                    if index < 0 or index >= len(_cache):
                        return self._json({'ok': False, 'error': 'index out of range'}, 404)
                    song = _cache[index]
                client = get_client(getattr(song, 'source', 'KuwoMusicClient'))
                client.download([[song]])
                return self._json({'ok': True, 'saved': getattr(song, 'save_path', None)})
            return self._json({'ok': False, 'error': 'not found'}, 404)
        except Exception as exc:
            return self._json({'ok': False, 'error': str(exc), 'trace': traceback.format_exc(limit=3)}, 500)

    def _handle_search(self, keyword: str, limit: int, sources: list):
        with _search_lock:
            active = [s for s in sources if s not in _disabled]
            results: dict = {}
            failed: dict = {}
            threads = []
            for src in active:
                t = threading.Thread(target=search_one, args=(src, keyword, results), daemon=True)
                t.start()
                threads.append((src, t))
            deadline = time.monotonic() + SOURCE_TIMEOUT
            for src, t in threads:
                t.join(max(0.1, deadline - time.monotonic()))
                if t.is_alive():
                    failed[src] = 'timeout'
                    _timeout_counts[src] = _timeout_counts.get(src, 0) + 1
                    if _timeout_counts[src] >= SOURCE_MAX_TIMEOUTS:
                        _disabled.add(src)
                else:
                    _timeout_counts[src] = 0

            flat = []
            for src in active:
                value = results.get(src)
                if isinstance(value, Exception):
                    failed[src] = str(value)[:160]
                elif isinstance(value, list):
                    flat.extend(value)

            with _cache_lock:
                _cache.clear()
                _cache.extend(flat)
            items = [serialize(song, i) for i, song in enumerate(flat[:limit])]
            return self._json({
                'ok': True,
                'keyword': keyword,
                'total': len(flat),
                'items': items,
                'failed': failed,
                'sources': active,
            })


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=34115)
    args = parser.parse_args()
    server = ThreadingHTTPServer(('127.0.0.1', args.port), Handler)
    print(f'[phoenix-musicdl] listening on 127.0.0.1:{args.port}', flush=True)
    server.serve_forever()


if __name__ == '__main__':
    sys.exit(main())
