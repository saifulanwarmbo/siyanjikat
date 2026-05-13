import { app, BrowserWindow } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Tambahkan baris ini untuk mencegah error pembacaan file di Windows
app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-gpu-sandbox');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    autoHideMenuBar: true, // Menyembunyikan menu bar default bawaan Windows/Linux
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      webSecurity: false // Membantu mengatasi masalah CORS saat memuat file lokal
    },
  });

  const isDev = process.env.NODE_ENV === 'development';
  
  if (isDev) {
    // Saat mode development, Electron akan memuat server Vite lokal
    win.loadURL('http://localhost:3000');
  } else {
    // Saat mode production (setelah dibuild), Electron memuat file index.html hasil build
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
