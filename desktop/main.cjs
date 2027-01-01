const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');
const { spawn } = require('node:child_process');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');

let mainWindow = null;
let serverProcess = null;

function findFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function waitForHealth(url, timeoutMs = 15000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    function attempt() {
      http
        .get(url, (res) => {
          res.resume();
          if (res.statusCode === 200) {
            resolve();
          } else {
            retry();
          }
        })
        .on('error', retry);
    }

    function retry() {
      if (Date.now() - started > timeoutMs) {
        reject(new Error(`Timed out waiting for local API at ${url}`));
        return;
      }
      setTimeout(attempt, 250);
    }

    attempt();
  });
}

async function startEmbeddedServer() {
  const port = await findFreePort();
  const isPackaged = app.isPackaged;
  const baseDir = isPackaged ? process.resourcesPath : path.resolve(__dirname, '..');
  const serverEntry = path.join(baseDir, 'server', 'dist', 'index.js');
  const clientDist = path.join(baseDir, 'client', 'dist');
  const dbPath = path.join(app.getPath('userData'), 'stocktake.db');
  const desktopSqlite = require.resolve('better-sqlite3');

  serverProcess = spawn(process.execPath, [serverEntry], {
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      PORT: String(port),
      STOCKTAKE_DB_PATH: dbPath,
      STOCKTAKE_CLIENT_DIST: clientDist,
      STOCKTAKE_SQLITE_MODULE: desktopSqlite,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  serverProcess.stdout?.on('data', (chunk) => process.stdout.write(`[Desktop API] ${chunk}`));
  serverProcess.stderr?.on('data', (chunk) => process.stderr.write(`[Desktop API] ${chunk}`));

  const baseUrl = `http://127.0.0.1:${port}`;
  await waitForHealth(`${baseUrl}/api/health`);
  return baseUrl;
}

function buildAppMenu() {
  const dataDir = app.getPath('userData');
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Open Local Database Folder',
          click: () => shell.openPath(dataDir),
        },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About Quophy StockTake',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'About Quophy StockTake',
              message: 'Quophy StockTake Desktop',
              detail: `Version ${app.getVersion()}\nLocal SQLite DB: ${path.join(dataDir, 'stocktake.db')}`,
            });
          },
        },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

async function createMainWindow() {
  const targetUrl = process.env.STOCKTAKE_DEV_URL || (await startEmbeddedServer());

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    title: 'Quophy StockTake',
    backgroundColor: '#032b36',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  await mainWindow.loadURL(targetUrl);
}

ipcMain.handle('desktop:open-data-folder', async () => {
  await shell.openPath(app.getPath('userData'));
  return app.getPath('userData');
});

app.whenReady().then(async () => {
  buildAppMenu();
  try {
    await createMainWindow();
  } catch (err) {
    dialog.showErrorBox('Startup Error', err instanceof Error ? err.message : String(err));
    app.quit();
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('before-quit', () => {
  if (serverProcess && !serverProcess.killed) {
    serverProcess.kill();
    serverProcess = null;
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
