import sys
from playwright.sync_api import sync_playwright

out = sys.argv[1]
with sync_playwright() as p:
    b = p.chromium.connect_over_cdp('http://127.0.0.1:9222')
    pages = [pg for ctx in b.contexts for pg in ctx.pages]
    print('pages:', [(pg.title(), pg.url[:60]) for pg in pages])
    main = None
    for pg in pages:
        if 'index.html' in pg.url:
            main = pg
            break
    if main is None:
        main = pages[0]
    main.set_viewport_size({'width': 1280, 'height': 800})
    main.wait_for_timeout(3000)
    print('title:', main.title())
    main.screenshot(path=out)
    print('shot', out)
    b.close()
