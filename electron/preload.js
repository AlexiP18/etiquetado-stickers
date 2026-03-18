const { contextBridge, ipcRenderer } = require('electron');

// Exponer APIs seguras al renderer
contextBridge.exposeInMainWorld('electronAPI', {
  // --- Clientes ---
  clientes: {
    getAll: () => ipcRenderer.invoke('db:clientes:getAll'),
    create: (data) => ipcRenderer.invoke('db:clientes:create', data),
    update: (id, data) => ipcRenderer.invoke('db:clientes:update', id, data),
    delete: (id) => ipcRenderer.invoke('db:clientes:delete', id),
  },

  // --- Órdenes ---
  ordenes: {
    getAll: () => ipcRenderer.invoke('db:ordenes:getAll'),
    getById: (id) => ipcRenderer.invoke('db:ordenes:getById', id),
    create: (data) => ipcRenderer.invoke('db:ordenes:create', data),
    update: (id, data) => ipcRenderer.invoke('db:ordenes:update', id, data),
    delete: (id) => ipcRenderer.invoke('db:ordenes:delete', id),
  },

  // --- Productos ---
  productos: {
    getAll: () => ipcRenderer.invoke('db:productos:getAll'),
    getByOrden: (ordenId) => ipcRenderer.invoke('db:productos:getByOrden', ordenId),
    create: (data) => ipcRenderer.invoke('db:productos:create', data),
    update: (id, data) => ipcRenderer.invoke('db:productos:update', id, data),
    delete: (id) => ipcRenderer.invoke('db:productos:delete', id),
    bulkCreate: (productos) => ipcRenderer.invoke('db:productos:bulkCreate', productos),
  },

  // --- Marcas ---
  marcas: {
    getAll: () => ipcRenderer.invoke('db:marcas:getAll'),
    create: (data) => ipcRenderer.invoke('db:marcas:create', data),
    update: (id, data) => ipcRenderer.invoke('db:marcas:update', id, data),
    delete: (id) => ipcRenderer.invoke('db:marcas:delete', id),
  },

  // --- Colores ---
  colores: {
    getAll: () => ipcRenderer.invoke('db:colores:getAll'),
    create: (data) => ipcRenderer.invoke('db:colores:create', data),
    update: (id, data) => ipcRenderer.invoke('db:colores:update', id, data),
    delete: (id) => ipcRenderer.invoke('db:colores:delete', id),
  },

  // --- Plantillas ---
  plantillas: {
    getAll: () => ipcRenderer.invoke('db:plantillas:getAll'),
    getById: (id) => ipcRenderer.invoke('db:plantillas:getById', id),
    create: (data) => ipcRenderer.invoke('db:plantillas:create', data),
    update: (id, data) => ipcRenderer.invoke('db:plantillas:update', id, data),
    delete: (id) => ipcRenderer.invoke('db:plantillas:delete', id),
  },

  // --- Imágenes (Base de datos) ---
  imagenes: {
    getAll: () => ipcRenderer.invoke('db:imagenes:getAll'),
    getById: (id) => ipcRenderer.invoke('db:imagenes:getById', id),
    create: (data) => ipcRenderer.invoke('db:imagenes:create', data),
    update: (id, data) => ipcRenderer.invoke('db:imagenes:update', id, data),
    delete: (id) => ipcRenderer.invoke('db:imagenes:delete', id),
  },

  // --- Imágenes (Sistema de archivos) ---
  images: {
    select: () => ipcRenderer.invoke('images:select'),
    save: (sourcePath, codigo) => ipcRenderer.invoke('images:save', sourcePath, codigo),
    getByCode: (codigo) => ipcRenderer.invoke('images:getByCode', codigo),
    delete: (codigo) => ipcRenderer.invoke('images:delete', codigo),
    convertToSketch: (imagePath) => ipcRenderer.invoke('images:convertToSketch', imagePath),
  },

  // Método de conversión a boceto
  convertToSketch: (imagenId) => ipcRenderer.invoke('sketch:convert', imagenId),

  // --- Excel ---
  excel: {
    selectFile: () => ipcRenderer.invoke('excel:selectFile'),
    import: () => ipcRenderer.invoke('excel:import'),
    export: (data, filename) => ipcRenderer.invoke('excel:export', data, filename),
    downloadTemplate: () => ipcRenderer.invoke('excel:downloadTemplate'),
    parseFile: (filePath) => ipcRenderer.invoke('excel:parseFile', filePath),
  },

  // --- PDF ---
  pdf: {
    generate: (data, tipo, plantillaId) => ipcRenderer.invoke('pdf:generate', data, tipo, plantillaId),
    preview: (data, tipo, plantillaId) => ipcRenderer.invoke('pdf:preview', data, tipo, plantillaId),
    save: (pdfBuffer) => ipcRenderer.invoke('pdf:save', pdfBuffer),
    print: (pdfBase64) => ipcRenderer.invoke('pdf:print', pdfBase64),
    printDirect: (pdfBase64, printerName) => ipcRenderer.invoke('pdf:printDirect', pdfBase64, printerName),
  },

  // --- Sistema ---
  system: {
    getAppPath: () => ipcRenderer.invoke('system:getAppPath'),
    selectFolder: () => ipcRenderer.invoke('system:selectFolder'),
    getPrinters: () => ipcRenderer.invoke('system:getPrinters'),
  },

  // --- Configuración ---
  getConfiguracion: () => ipcRenderer.invoke('db:configuracion:get'),
  updateConfiguracion: (data) => ipcRenderer.invoke('db:configuracion:update', data),

  // --- Backup ---
  createBackup: (rutaBackup) => ipcRenderer.invoke('backup:create', rutaBackup),
  restoreBackup: () => ipcRenderer.invoke('backup:restore'),
  restartApp: () => ipcRenderer.invoke('app:restart'),
  
  // --- Backup Completo (ZIP) ---
  backup: {
    createFull: (outputPath) => ipcRenderer.invoke('backup:createFull', outputPath),
    restoreFull: () => ipcRenderer.invoke('backup:restoreFull'),
    exportJson: (outputPath) => ipcRenderer.invoke('backup:exportJson', outputPath),
    importJson: () => ipcRenderer.invoke('backup:importJson'),
    selectFolder: () => ipcRenderer.invoke('backup:selectFolder'),
  },

  // --- Historial de Actividad ---
  historial: {
    getAll: (entidad, entidadId, limit) => ipcRenderer.invoke('historial:getAll', entidad, entidadId, limit),
    getByOrden: (ordenId, limit) => ipcRenderer.invoke('historial:getByOrden', ordenId, limit),
    registrar: (data) => ipcRenderer.invoke('historial:registrar', data),
  },

  // --- Métodos directos para estadísticas ---
  getOrdenes: () => ipcRenderer.invoke('db:ordenes:getAll'),
  getClientes: () => ipcRenderer.invoke('db:clientes:getAll'),
  getProductos: () => ipcRenderer.invoke('db:productos:getAll'),
  getMarcas: () => ipcRenderer.invoke('db:marcas:getAll'),
  getColores: () => ipcRenderer.invoke('db:colores:getAll'),
  getImagenes: () => ipcRenderer.invoke('db:imagenes:getAll'),
  getPlantillas: () => ipcRenderer.invoke('db:plantillas:getAll'),

  // --- Selección de carpeta ---
  selectFolder: () => ipcRenderer.invoke('system:selectFolder'),
});
