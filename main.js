const { app, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
let win, tray, quitting = false;
const linux = process.platform === 'linux';
const defaults = () => ({ tasks: [], position: null, mood: 65, name: 'Mochi', launchAtLogin: false });
let data;
function sanitize(value) {
  const d = defaults();
  if (!value || typeof value !== 'object') return d;
  d.tasks = Array.isArray(value.tasks) ? value.tasks.slice(0, 500).filter(t => t && typeof t.id === 'string' && typeof t.text === 'string').map(t => ({ id: t.id.slice(0,100), text: t.text.slice(0,500), done: !!t.done, due: typeof t.due === 'string' ? t.due.slice(0,40) : '' })) : [];
  d.position = value.position && Number.isFinite(value.position.x) && Number.isFinite(value.position.y) ? value.position : null;
  d.mood = Math.max(0, Math.min(100, Number(value.mood) || 65));
  d.name = typeof value.name === 'string' ? value.name.slice(0,30) : d.name;
  d.launchAtLogin = !!value.launchAtLogin;
  return d;
}
function save(value) {
  data = sanitize(value);
  const file = path.join(app.getPath('userData'), 'companion.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file + '.tmp', JSON.stringify(data, null, 2));
  fs.renameSync(file + '.tmp', file);
  return data;
}
function bounds() { return linux ? { x: 0, y: 0, width: 460, height: 620, scaleFactor: screen.getPrimaryDisplay().scaleFactor, compact: true } : { ...screen.getPrimaryDisplay().workArea, scaleFactor: screen.getPrimaryDisplay().scaleFactor, compact: false }; }
function bringBack() { win.show(); win.webContents.send('pet:action', 'return'); }
function buildTray() {
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Bring pet back', click: bringBack },
    { label: 'Feed treat', click: () => { win.show(); win.webContents.send('pet:action', 'feed'); } },
    { type: 'separator' },
    { label: 'Launch at login', type: 'checkbox', checked: data.launchAtLogin, enabled: process.platform !== 'linux', click: item => { app.setLoginItemSettings({ openAtLogin: item.checked }); save({ ...data, launchAtLogin: item.checked }); } },
    { label: 'Quit', click: () => { quitting = true; app.quit(); } }
  ]));
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
app.on('second-instance', () => win && bringBack());
app.whenReady().then(() => {
  if (process.argv.includes('--smoke-test')) app.setPath('userData', path.join(__dirname, '.smoke-data'));
  try { data = sanitize(JSON.parse(fs.readFileSync(path.join(app.getPath('userData'), 'companion.json'), 'utf8'))); } catch { data = defaults(); }
  if (process.platform === 'darwin') app.dock.hide();
  const b = bounds();
  win = new BrowserWindow({ ...(linux ? { width: b.width, height: b.height } : b), transparent: true, frame: false, alwaysOnTop: true, hasShadow: false, resizable: false, skipTaskbar: true, focusable: true, show: false, webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: true } });
  win.setAlwaysOnTop(true, 'screen-saver');
  if (process.platform === 'darwin') win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  if (!linux) win.setIgnoreMouseEvents(true, { forward: true });
  win.loadFile('renderer/index.html');
  if (process.argv.includes('--smoke-test')) {
    win.webContents.once('did-finish-load', async () => {
      try {
        await new Promise(resolve=>setTimeout(resolve,800));
        await win.webContents.executeJavaScript(`if(!document.querySelector('#body svg'))throw new Error('Pet did not mount');document.querySelector('#panel').hidden=false;document.querySelector('#panel').style.left='100px';document.querySelector('#panel').style.top='100px';document.querySelector('#task-input').value='Make a little progress';document.querySelector('#add-form').requestSubmit();document.querySelector('.task:last-child .check').click();`);
        await new Promise(resolve=>setTimeout(resolve,500));
        const checks=await win.webContents.executeJavaScript(`(async()=>{const data=await window.pet.load();return {count:document.querySelectorAll('.task').length,completed:data.tasks.at(-1)?.done,state:document.querySelector('#pet').dataset.state,nodeAvailable:typeof require};})()`);
        if(!checks.completed||checks.nodeAvailable!=='undefined')throw new Error(JSON.stringify(checks));
        const image=await win.webContents.capturePage();fs.writeFileSync(path.join(__dirname,'smoke-preview.png'),image.toPNG());
        console.log('SMOKE PASS',JSON.stringify(checks));quitting=true;app.exit(0);
      }catch(error){console.error('SMOKE FAIL',error);quitting=true;app.exit(1);}
    });
  }
  win.once('ready-to-show', () => win.showInactive());
  win.on('close', e => { if (!quitting) { e.preventDefault(); win.hide(); } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.session.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (_, callback) => callback({ cancel: true }));
  const icon = nativeImage.createFromPath(path.join(__dirname, 'assets/tray.png'));
  tray = new Tray(icon); tray.setToolTip('Mochi · your little task companion'); tray.on('double-click', bringBack); buildTray();
  const resize = () => { const next = bounds(); if (!linux) win.setBounds({ x: next.x, y: next.y, width: next.width, height: next.height }); win.webContents.send('pet:bounds', next); };
  screen.on('display-metrics-changed', resize); screen.on('display-added', resize); screen.on('display-removed', resize);
  ipcMain.handle('pet:load', () => data);
  ipcMain.handle('pet:save', (_, value) => { try { return { ok: true, data: save({ ...value, launchAtLogin: data.launchAtLogin }) }; } catch { return { ok: false }; } });
  ipcMain.handle('pet:bounds', bounds);
  ipcMain.on('pet:interactive', (_, active) => { if (!linux) win.setIgnoreMouseEvents(!active, { forward: true }); });
  ipcMain.on('pet:hide', () => { if (!linux) win.setIgnoreMouseEvents(true, { forward: true }); win.hide(); });
  ipcMain.on('pet:focus', () => win.focus());
});
app.on('before-quit', () => { quitting = true; });
app.on('window-all-closed', () => {});
}
