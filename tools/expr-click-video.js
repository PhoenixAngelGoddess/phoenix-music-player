(async () => {
  const req = process.mainModule.require.bind(process.mainModule)
  const { BrowserWindow } = req('electron')
  const wins = BrowserWindow.getAllWindows().filter(w => !w.isDestroyed())
  if (!wins.length) return 'no window'
  const w = wins.find(x => x.getTitle().includes('Phoenix')) || wins[0]
  const nav = await w.webContents.executeJavaScript(`(() => {
    const all = [...document.querySelectorAll('*')].filter(e => e.children.length === 0 && e.textContent.trim() === '凤凰增强');
    if (!all.length) return 'no-nav';
    all[0].click();
    return 'nav-ok';
  })()`)
  await new Promise(r => setTimeout(r, 1200))
  const js = `(() => {
    const all = [...document.querySelectorAll('*')].filter(e => e.children.length === 0 && e.textContent.trim() === '打开视频模块');
    if (!all.length) return 'no-button';
    const el = all[0];
    const clickable = el.closest('button') || el.closest('.base-btn') || el.parentElement;
    clickable.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    return 'clicked:' + clickable.tagName + ':' + (clickable.className || '');
  })()`
  const first = await w.webContents.executeJavaScript(js)
  await new Promise(r => setTimeout(r, 4000))
  const msg = await w.webContents.executeJavaScript(`(() => {
    const rows = [...document.querySelectorAll('.p.small')].map(e => e.textContent.trim()).filter(Boolean);
    return rows.slice(0, 5).join(' || ');
  })()`)
  return nav + ' | ' + first + ' ### ' + msg
})()
