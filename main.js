const { app, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage, desktopCapturer } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
let win, tray, quitting = false;
const linux = process.platform === 'linux';
const defaults = () => ({ tasks: [], position: null, mood: 65, name: 'Pikachu', launchAtLogin: false });
let data;
function sanitize(value) {
  const d = defaults();
  if (!value || typeof value !== 'object') return d;
  d.tasks = Array.isArray(value.tasks) ? value.tasks.slice(0, 500).filter(t => t && typeof t.id === 'string' && typeof t.text === 'string').map(t => ({ id: t.id.slice(0,100), text: t.text.slice(0,500), done: !!t.done, due: typeof t.due === 'string' ? t.due.slice(0,40) : '' })) : [];
  d.position = value.position && Number.isFinite(value.position.x) && Number.isFinite(value.position.y) ? value.position : null;
  d.mood = Math.max(0, Math.min(100, Number(value.mood) || 65));
  d.name = typeof value.name === 'string' ? value.name.slice(0,30) : d.name;
  d.launchAtLogin = !!value.launchAtLogin;
  const s=value.settings||{};
  d.settings={size:['small','medium','large'].includes(s.size)?s.size:'medium',activity:s.activity==='playful'?'playful':'calm',theme:['peach','sage','lavender'].includes(s.theme)?s.theme:'peach',quiet:s.quiet===true};
  d.settings.musicIntensity = Number.isFinite(s.musicIntensity) ? Math.max(0.2, Math.min(1, s.musicIntensity)) : 0.45;
  d.settings.musicBounce = s.musicBounce === true;
  for(const [key,fallback,min,max] of [['focusMinutes',25,1,180],['breakMinutes',5,1,60],['panelWidth',400,340,640],['panelHeight',600,400,900]])d.settings[key]=Number.isFinite(s[key])?Math.max(min,Math.min(max,s[key])):fallback;
  const t=value.timer;
  if(t&&['focus','break'].includes(t.mode)&&Number.isFinite(t.remaining)&&Number.isFinite(t.endsAt))d.timer={mode:t.mode,running:t.running===true,remaining:Math.max(0,Math.min(10800000,t.remaining)),endsAt:Math.min(Date.now()+10800000,Math.max(0,t.endsAt))};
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
    { label: 'Bring Pikachu back', click: bringBack },
    { label: 'Give Pikachu a berry', click: () => { win.show(); win.webContents.send('pet:action', 'feed'); } },
    { type: 'separator' },
    { label: 'Launch at login', type: 'checkbox', checked: data.launchAtLogin, enabled: process.platform !== 'linux', click: item => { app.setLoginItemSettings({ openAtLogin: item.checked }); save({ ...data, launchAtLogin: item.checked }); } },
    { label: 'Quit', click: () => { quitting = true; app.quit(); } }
  ]));
}
if(process.argv.includes('--smoke-test')){const testPath=path.join(__dirname,'.smoke-data');fs.mkdirSync(testPath,{recursive:true});app.setPath('userData',testPath);}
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
  let audioCaptureDeadline = 0;
  ipcMain.handle('pet:arm-audio', event => {
    if (process.platform !== 'win32' || event.sender !== win.webContents) throw new Error('System audio unavailable');
    audioCaptureDeadline = Date.now() + 10000;
  });
  win.webContents.session.setDisplayMediaRequestHandler(async (request, callback) => {
    if (process.platform !== 'win32' || request.frame !== win.webContents.mainFrame || !request.audioRequested || Date.now() > audioCaptureDeadline) {
      callback({});
      return;
    }
    audioCaptureDeadline = 0;
    try {
      const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } });
      if (!sources.length) { callback({}); return; }
      callback({ video: sources[0], audio: 'loopback' });
    } catch { callback({}); }
  });
  if (process.platform === 'darwin') win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  if (!linux) win.setIgnoreMouseEvents(true, { forward: true });
  win.loadFile('renderer/index.html');
  if (process.argv.includes('--smoke-test')) {
    win.webContents.once('did-finish-load', async () => {
      try {
        await new Promise(resolve=>setTimeout(resolve,800));
        const checks=await win.webContents.executeJavaScript(fs.readFileSync(path.join(__dirname,'scripts/smoke-renderer.js'),'utf8'), true);
        const image=await win.webContents.capturePage();fs.writeFileSync(path.join(__dirname,'smoke-preview.png'),image.toPNG());
        if (process.argv.includes('--preview-art')) {
          win.webContents.setZoomFactor(3);
          await new Promise(resolve => setTimeout(resolve, 200));
          await win.webContents.executeJavaScript(`
            document.querySelector('#panel').hidden = true;
            document.querySelector('#bubble').style.display = 'none';
            document.querySelector('#pet').style.transform = 'translate(20px, 20px)';
            const previewStyle = document.createElement('style');
            previewStyle.textContent = '#pet { transform: translate(20px, 20px) !important; }';
            document.head.append(previewStyle);
            document.querySelector('#body').style.scale = '1';
            document.querySelector('#pet').dataset.state = 'idle';
            document.querySelectorAll('#body, #body *').forEach(element => element.style.animation = 'none');
          `);
          for (const mode of ['idle', 'earphones']) {
            await win.webContents.executeJavaScript(`document.querySelector('#pet').classList.toggle('listening', ${mode === 'earphones'});`);
            await new Promise(resolve => setTimeout(resolve, 200));
            const preview = await win.webContents.capturePage();
            fs.writeFileSync(path.join(__dirname, '.smoke-data', `pikachu-${mode}.png`), preview.toPNG());
          }
        }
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
  tray = new Tray(icon); tray.setToolTip('Pikachu · your task companion'); tray.on('double-click', bringBack); buildTray();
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


