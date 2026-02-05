const { app, BrowserWindow, ipcMain, screen } = require('electron');
const path = require('path');
const dgram = require('dgram');
const fs = require('fs');

let mainWindow;

function createWindow() {
  const displays = screen.getAllDisplays();

  // Prefer external display for projection if available
  const externalDisplay = displays.find(display => display.bounds.x !== 0 || display.bounds.y !== 0);
  const displayToUse = externalDisplay || displays[0];

  mainWindow = new BrowserWindow({
    x: displayToUse.bounds.x,
    y: displayToUse.bounds.y,
    width: displayToUse.bounds.width,
    height: displayToUse.bounds.height,
    fullscreen: true,
    backgroundColor: '#000000',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  mainWindow.loadFile('index.html');

  // Open DevTools only if on primary display (for debugging purposes if needed)
  if (!externalDisplay) {
    // mainWindow.webContents.openDevTools(); 
  }

  console.log(`✓ Window created on ${externalDisplay ? 'external' : 'primary'} display`);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// --- UDP LISTENER ---
const PORT = 5052;
const HOST = '0.0.0.0';
const server = dgram.createSocket('udp4');

server.on('listening', () => {
  const address = server.address();
  console.log(`UDP Server listening on ${address.address}:${address.port}`);
});

server.on('message', (msg, rinfo) => {
  const message = msg.toString();
  // Send to main window
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('udp-data', message);
  }
});

server.bind(PORT, HOST);

// --- IPC HANDLERS ---
ipcMain.on('get-videos', (event) => {
  try {
    const videosFolder = path.join(__dirname, '3d models', 'Videos');
    const files = fs.readdirSync(videosFolder);
    const videos = files.filter(f =>
      f.endsWith('.mp4') || f.endsWith('.webm') || f.endsWith('.mov')
    );
    event.reply('videos-list', videos);
  } catch (err) {
    console.error('Failed to list videos:', err);
    event.reply('videos-list', []);
  }
});
