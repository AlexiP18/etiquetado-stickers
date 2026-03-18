const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const isDev = process.env.NODE_ENV !== 'production';

// Importar servicios del backend
const DatabaseService = require('../server/services/DatabaseService');
const ImageService = require('../server/services/ImageService');
const ExcelService = require('../server/services/ExcelService');
const PDFService = require('../server/services/PDFService');
const SketchService = require('../server/services/SketchService');
const BackupService = require('../server/services/BackupService');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    icon: path.join(__dirname, '../public/icon.ico'),
    titleBarStyle: 'hiddenInset',
    frame: true,
    backgroundColor: '#f8fafc',
  });

  // Cargar la aplicación
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Inicializar la aplicación
app.whenReady().then(async () => {
  // Inicializar base de datos
  await DatabaseService.initialize();
  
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

// ==================== IPC HANDLERS ====================

// --- Base de Datos: Clientes ---
ipcMain.handle('db:clientes:getAll', async () => {
  return DatabaseService.getClientes();
});

ipcMain.handle('db:clientes:create', async (event, data) => {
  return DatabaseService.createCliente(data);
});

ipcMain.handle('db:clientes:update', async (event, id, data) => {
  return DatabaseService.updateCliente(id, data);
});

ipcMain.handle('db:clientes:delete', async (event, id) => {
  return DatabaseService.deleteCliente(id);
});

// --- Base de Datos: Órdenes ---
ipcMain.handle('db:ordenes:getAll', async () => {
  return DatabaseService.getOrdenes();
});

ipcMain.handle('db:ordenes:getById', async (event, id) => {
  return DatabaseService.getOrdenById(id);
});

ipcMain.handle('db:ordenes:create', async (event, data) => {
  return DatabaseService.createOrden(data);
});

ipcMain.handle('db:ordenes:update', async (event, id, data) => {
  return DatabaseService.updateOrden(id, data);
});

ipcMain.handle('db:ordenes:delete', async (event, id) => {
  return DatabaseService.deleteOrden(id);
});

// --- Base de Datos: Productos ---
ipcMain.handle('db:productos:getByOrden', async (event, ordenId) => {
  return DatabaseService.getProductosByOrden(ordenId);
});

ipcMain.handle('db:productos:create', async (event, data) => {
  return DatabaseService.createProducto(data);
});

ipcMain.handle('db:productos:update', async (event, id, data) => {
  return DatabaseService.updateProducto(id, data);
});

ipcMain.handle('db:productos:delete', async (event, id) => {
  return DatabaseService.deleteProducto(id);
});

ipcMain.handle('db:productos:bulkCreate', async (event, productos) => {
  return DatabaseService.bulkCreateProductos(productos);
});

// --- Base de Datos: Marcas ---
ipcMain.handle('db:marcas:getAll', async () => {
  return DatabaseService.getMarcas();
});

ipcMain.handle('db:marcas:create', async (event, data) => {
  return DatabaseService.createMarca(data);
});

ipcMain.handle('db:marcas:update', async (event, id, data) => {
  return DatabaseService.updateMarca(id, data);
});

ipcMain.handle('db:marcas:delete', async (event, id) => {
  return DatabaseService.deleteMarca(id);
});

// --- Base de Datos: Colores ---
ipcMain.handle('db:colores:getAll', async () => {
  return DatabaseService.getColores();
});

ipcMain.handle('db:colores:create', async (event, data) => {
  return DatabaseService.createColor(data);
});

ipcMain.handle('db:colores:update', async (event, id, data) => {
  return DatabaseService.updateColor(id, data);
});

ipcMain.handle('db:colores:delete', async (event, id) => {
  return DatabaseService.deleteColor(id);
});

// --- Base de Datos: Plantillas ---
ipcMain.handle('db:plantillas:getAll', async () => {
  return DatabaseService.getPlantillas();
});

ipcMain.handle('db:plantillas:getById', async (event, id) => {
  return DatabaseService.getPlantillaById(id);
});

ipcMain.handle('db:plantillas:create', async (event, data) => {
  return DatabaseService.createPlantilla(data);
});

ipcMain.handle('db:plantillas:update', async (event, id, data) => {
  return DatabaseService.updatePlantilla(id, data);
});

ipcMain.handle('db:plantillas:delete', async (event, id) => {
  return DatabaseService.deletePlantilla(id);
});

// --- Imágenes ---
ipcMain.handle('images:select', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Imágenes', extensions: ['png', 'jpg', 'jpeg', 'bmp', 'webp'] }
    ]
  });
  
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

ipcMain.handle('images:save', async (event, sourcePath, codigo) => {
  return ImageService.saveImage(sourcePath, codigo);
});

ipcMain.handle('images:getByCode', async (event, codigo) => {
  return ImageService.getImageByCode(codigo);
});

ipcMain.handle('images:delete', async (event, codigo) => {
  return ImageService.deleteImage(codigo);
});

ipcMain.handle('images:convertToSketch', async (event, imagePath) => {
  return SketchService.convertToSketch(imagePath);
});

// --- Excel ---
ipcMain.handle('excel:selectFile', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Excel', extensions: ['xlsx', 'xls'] }
    ]
  });
  
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

ipcMain.handle('excel:parseFile', async (event, filePath) => {
  return ExcelService.importExcel(filePath);
});

ipcMain.handle('excel:import', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Excel', extensions: ['xlsx', 'xls'] }
    ]
  });
  
  if (!result.canceled && result.filePaths.length > 0) {
    return ExcelService.importExcel(result.filePaths[0]);
  }
  return null;
});

ipcMain.handle('excel:export', async (event, data, filename) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: filename || 'datos_ordenes.xlsx',
    filters: [
      { name: 'Excel', extensions: ['xlsx'] }
    ]
  });
  
  if (!result.canceled && result.filePath) {
    return ExcelService.exportExcel(data, result.filePath);
  }
  return null;
});

ipcMain.handle('excel:downloadTemplate', async () => {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: 'plantilla_stickers.xlsx',
    filters: [
      { name: 'Excel', extensions: ['xlsx'] }
    ]
  });
  
  if (!result.canceled && result.filePath) {
    return ExcelService.createTemplate(result.filePath);
  }
  return null;
});

// --- PDF ---
ipcMain.handle('pdf:generate', async (event, data, tipo, plantillaId) => {
  return PDFService.generatePDF(data, tipo, plantillaId);
});

ipcMain.handle('pdf:preview', async (event, data, tipo, plantillaId) => {
  return PDFService.generatePreview(data, tipo, plantillaId);
});

ipcMain.handle('pdf:save', async (event, pdfBuffer) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: `stickers_${Date.now()}.pdf`,
    filters: [
      { name: 'PDF', extensions: ['pdf'] }
    ]
  });
  
  if (!result.canceled && result.filePath) {
    return PDFService.savePDF(pdfBuffer, result.filePath);
  }
  return null;
});

ipcMain.handle('pdf:print', async (event, pdfBase64) => {
  try {
    // Create a hidden window for printing
    const { BrowserWindow } = require('electron');
    const printWindow = new BrowserWindow({
      show: false,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true
      }
    });

    // Create a data URL for the PDF
    const pdfDataUrl = `data:application/pdf;base64,${pdfBase64}`;
    
    // Load the PDF
    await printWindow.loadURL(pdfDataUrl);
    
    // Get printers
    const printers = await printWindow.webContents.getPrintersAsync();
    
    // Print
    printWindow.webContents.print({
      silent: false, // Show print dialog
      printBackground: true,
      margins: {
        marginType: 'none'
      }
    }, (success, failureReason) => {
      printWindow.close();
      if (!success) {
        console.error('Print failed:', failureReason);
      }
    });
    
    return { success: true };
  } catch (error) {
    console.error('Print error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('system:getPrinters', async () => {
  try {
    const printers = await mainWindow.webContents.getPrintersAsync();
    return printers;
  } catch (error) {
    console.error('Error getting printers:', error);
    return [];
  }
});

ipcMain.handle('pdf:printDirect', async (event, pdfBase64, printerName) => {
  try {
    const fs = require('fs');
    const path = require('path');
    const tempDir = app.getPath('temp');
    const tempFile = path.join(tempDir, `print_${Date.now()}.pdf`);
    
    // Save PDF to temp file
    const buffer = Buffer.from(pdfBase64, 'base64');
    fs.writeFileSync(tempFile, buffer);
    
    // Create hidden window for printing
    const { BrowserWindow } = require('electron');
    const printWindow = new BrowserWindow({
      show: false,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true
      }
    });

    // Load the PDF file
    await printWindow.loadFile(tempFile);
    
    const printOptions = {
      silent: true, // No dialog
      printBackground: true,
      margins: { marginType: 'none' }
    };
    
    if (printerName) {
      printOptions.deviceName = printerName;
    }
    
    return new Promise((resolve) => {
      printWindow.webContents.print(printOptions, (success, failureReason) => {
        printWindow.close();
        // Clean up temp file
        try { fs.unlinkSync(tempFile); } catch (e) {}
        
        if (success) {
          resolve({ success: true });
        } else {
          resolve({ success: false, error: failureReason });
        }
      });
    });
  } catch (error) {
    console.error('Direct print error:', error);
    return { success: false, error: error.message };
  }
});

// --- Sistema ---
ipcMain.handle('system:getAppPath', async () => {
  return app.getPath('userData');
});

ipcMain.handle('system:selectFolder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory']
  });
  
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

// --- Base de Datos: Imágenes ---
ipcMain.handle('db:imagenes:getAll', async () => {
  return DatabaseService.getImagenes();
});

ipcMain.handle('db:imagenes:getById', async (event, id) => {
  return DatabaseService.getImagenById(id);
});

ipcMain.handle('db:imagenes:create', async (event, data) => {
  return DatabaseService.createImagen(data);
});

ipcMain.handle('db:imagenes:update', async (event, id, data) => {
  return DatabaseService.updateImagen(id, data);
});

ipcMain.handle('db:imagenes:delete', async (event, id) => {
  return DatabaseService.deleteImagen(id);
});

// --- Productos: getAll ---
ipcMain.handle('db:productos:getAll', async () => {
  return DatabaseService.getAllProductos();
});

// --- Configuración ---
ipcMain.handle('db:configuracion:get', async () => {
  return DatabaseService.getConfiguracion();
});

ipcMain.handle('db:configuracion:update', async (event, data) => {
  return DatabaseService.updateConfiguracion(data);
});

// --- Sketch Conversion ---
ipcMain.handle('sketch:convert', async (event, imagenId) => {
  try {
    const imagen = await DatabaseService.getImagenById(imagenId);
    if (!imagen || !imagen.ruta) {
      return { success: false, error: 'Imagen no encontrada' };
    }
    return SketchService.convertToSketch(imagen.ruta);
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// --- Backup ---
ipcMain.handle('backup:create', async (event, rutaBackup) => {
  const fs = require('fs');
  const dbPath = path.join(app.getPath('userData'), 'etiquetado.db');
  
  if (!rutaBackup) {
    return { success: false, error: 'No se especificó ruta de backup' };
  }
  
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = path.join(rutaBackup, `backup_${timestamp}.db`);
    fs.copyFileSync(dbPath, backupFile);
    return { success: true, path: backupFile };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('backup:restore', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Base de datos', extensions: ['db'] }
    ]
  });
  
  if (result.canceled || result.filePaths.length === 0) {
    return { success: false, error: 'Operación cancelada' };
  }
  
  const fs = require('fs');
  const dbPath = path.join(app.getPath('userData'), 'etiquetado.db');
  
  try {
    // Cerrar conexión actual
    DatabaseService.close();
    
    // Copiar archivo de respaldo
    fs.copyFileSync(result.filePaths[0], dbPath);
    
    // Reinicializar
    await DatabaseService.initialize();
    
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('app:restart', () => {
  app.relaunch();
  app.exit();
});

// --- Historial de Actividad ---
ipcMain.handle('historial:getAll', async (event, entidad, entidadId, limit) => {
  return DatabaseService.getHistorial(entidad, entidadId, limit);
});

ipcMain.handle('historial:getByOrden', async (event, ordenId, limit) => {
  return DatabaseService.getHistorialByOrden(ordenId, limit);
});

ipcMain.handle('historial:registrar', async (event, data) => {
  return DatabaseService.registrarActividad(data);
});

// --- Backup Completo (ZIP) ---
ipcMain.handle('backup:createFull', async (event, outputPath) => {
  return BackupService.createFullBackup(outputPath);
});

ipcMain.handle('backup:restoreFull', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Backup ZIP', extensions: ['zip'] }
    ]
  });
  
  if (result.canceled || result.filePaths.length === 0) {
    return { success: false, error: 'Operación cancelada' };
  }
  
  // Cerrar conexión de base de datos antes de restaurar
  DatabaseService.close();
  
  const restoreResult = await BackupService.restoreFromBackup(result.filePaths[0]);
  
  // Reinicializar base de datos
  if (restoreResult.success) {
    await DatabaseService.initialize();
  }
  
  return restoreResult;
});

ipcMain.handle('backup:exportJson', async (event, outputPath) => {
  if (!outputPath) {
    const result = await dialog.showSaveDialog(mainWindow, {
      defaultPath: `stickerapp_data_${new Date().toISOString().slice(0,10)}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }]
    });
    if (result.canceled) return { success: false, error: 'Cancelado' };
    outputPath = path.dirname(result.filePath);
  }
  return BackupService.exportDataToJson(outputPath, DatabaseService);
});

ipcMain.handle('backup:importJson', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [{ name: 'JSON', extensions: ['json'] }]
  });
  
  if (result.canceled || result.filePaths.length === 0) {
    return { success: false, error: 'Operación cancelada' };
  }
  
  return BackupService.importDataFromJson(result.filePaths[0], DatabaseService);
});

ipcMain.handle('backup:selectFolder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory']
  });
  
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});
