const { app, BrowserWindow, net, protocol } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { version } = require('../package.json');

const origin = 'maykey://app';
const uiFiles = new Set([
  '/index.html', '/style.css', '/renderer.mjs', '/music.mjs', '/piano.mjs', '/choir.svg',
]);

protocol.registerSchemesAsPrivileged([
  { scheme: 'maykey', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

function serveResource(request) {
  const { host, pathname } = new URL(request.url);
  if (host !== 'app' || request.method !== 'GET') return new Response(null, { status: 404 });

  if (pathname === '/version.json') return Response.json({ version });
  if (uiFiles.has(pathname)) {
    return net.fetch(pathToFileURL(path.join(__dirname, pathname.slice(1))).href);
  }
  if (/^\/piano\/(?:bank\.json|n\d{2}_v(?:8|11)\.flac)$/.test(pathname)) {
    const file = path.join(__dirname, '..', 'assets', 'salamander', 'browser', path.basename(pathname));
    return net.fetch(pathToFileURL(file).href);
  }
  return new Response(null, { status: 404 });
}

app.setName('MayKey');
const ready = app.whenReady().then(async () => {
  protocol.handle('maykey', serveResource);
  const window = new BrowserWindow({
    width: 1200,
    height: 900,
    minWidth: 720,
    minHeight: 610,
    backgroundColor: '#0b1830',
    autoHideMenuBar: true,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
  });
  window.removeMenu();
  window.webContents.on('will-navigate', event => event.preventDefault());
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  await window.loadURL(`${origin}/index.html`);
  return window;
});

app.on('window-all-closed', () => app.quit());
module.exports = { ready };
