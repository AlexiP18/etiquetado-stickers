const fs = require('fs');
const path = require('path');
const archiver = require('archiver');
const { app } = require('electron');

class BackupService {
  constructor() {
    this.backupDir = null;
  }

  getDataPath() {
    const isDev = process.env.NODE_ENV !== 'production';
    return isDev 
      ? path.join(__dirname, '../../data')
      : path.join(app.getPath('userData'), 'data');
  }

  getImagesPath() {
    return path.join(this.getDataPath(), 'images');
  }

  /**
   * Crea un backup completo en formato ZIP
   * Incluye: base de datos + imágenes + configuración
   */
  async createFullBackup(outputPath) {
    return new Promise((resolve, reject) => {
      try {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const backupFileName = `stickerapp_backup_${timestamp}.zip`;
        const fullPath = outputPath 
          ? path.join(outputPath, backupFileName)
          : path.join(app.getPath('downloads'), backupFileName);

        const output = fs.createWriteStream(fullPath);
        const archive = archiver('zip', { zlib: { level: 9 } });

        output.on('close', () => {
          resolve({
            success: true,
            path: fullPath,
            size: archive.pointer(),
            sizeFormatted: this.formatBytes(archive.pointer())
          });
        });

        archive.on('error', (err) => {
          reject({ success: false, error: err.message });
        });

        archive.pipe(output);

        // Agregar base de datos
        const dbPath = path.join(this.getDataPath(), 'stickerapp.db');
        if (fs.existsSync(dbPath)) {
          archive.file(dbPath, { name: 'database/stickerapp.db' });
        }

        // Agregar archivo WAL si existe
        const walPath = dbPath + '-wal';
        if (fs.existsSync(walPath)) {
          archive.file(walPath, { name: 'database/stickerapp.db-wal' });
        }

        // Agregar archivo SHM si existe
        const shmPath = dbPath + '-shm';
        if (fs.existsSync(shmPath)) {
          archive.file(shmPath, { name: 'database/stickerapp.db-shm' });
        }

        // Agregar carpeta de imágenes
        const imagesPath = this.getImagesPath();
        if (fs.existsSync(imagesPath)) {
          archive.directory(imagesPath, 'images');
        }

        // Agregar metadatos del backup
        const metadata = {
          version: '2.0.0',
          createdAt: new Date().toISOString(),
          platform: process.platform,
          nodeVersion: process.version
        };
        archive.append(JSON.stringify(metadata, null, 2), { name: 'backup_info.json' });

        archive.finalize();
      } catch (error) {
        reject({ success: false, error: error.message });
      }
    });
  }

  /**
   * Restaura un backup desde archivo ZIP
   */
  async restoreFromBackup(zipPath) {
    const extract = require('extract-zip');
    const tempDir = path.join(app.getPath('temp'), `restore_${Date.now()}`);
    
    try {
      // Crear directorio temporal
      fs.mkdirSync(tempDir, { recursive: true });

      // Extraer ZIP
      await extract(zipPath, { dir: tempDir });

      // Verificar que el backup es válido
      const metadataPath = path.join(tempDir, 'backup_info.json');
      if (!fs.existsSync(metadataPath)) {
        throw new Error('Archivo de backup inválido: falta backup_info.json');
      }

      const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));

      // Restaurar base de datos
      const backupDbPath = path.join(tempDir, 'database', 'stickerapp.db');
      if (fs.existsSync(backupDbPath)) {
        const targetDbPath = path.join(this.getDataPath(), 'stickerapp.db');
        
        // Crear directorio si no existe
        fs.mkdirSync(path.dirname(targetDbPath), { recursive: true });
        
        // Copiar archivo
        fs.copyFileSync(backupDbPath, targetDbPath);

        // Copiar WAL si existe
        const backupWalPath = path.join(tempDir, 'database', 'stickerapp.db-wal');
        if (fs.existsSync(backupWalPath)) {
          fs.copyFileSync(backupWalPath, targetDbPath + '-wal');
        }
      }

      // Restaurar imágenes
      const backupImagesPath = path.join(tempDir, 'images');
      if (fs.existsSync(backupImagesPath)) {
        const targetImagesPath = this.getImagesPath();
        fs.mkdirSync(targetImagesPath, { recursive: true });
        
        this.copyDirectory(backupImagesPath, targetImagesPath);
      }

      // Limpiar directorio temporal
      this.removeDirectory(tempDir);

      return {
        success: true,
        metadata,
        message: 'Backup restaurado correctamente. Reinicie la aplicación para aplicar los cambios.'
      };
    } catch (error) {
      // Limpiar en caso de error
      if (fs.existsSync(tempDir)) {
        this.removeDirectory(tempDir);
      }
      return { success: false, error: error.message };
    }
  }

  /**
   * Exporta solo los datos a JSON (sin imágenes)
   */
  async exportDataToJson(outputPath, DatabaseService) {
    try {
      const data = {
        exportedAt: new Date().toISOString(),
        version: '2.0.0',
        clientes: DatabaseService.getClientes(),
        ordenes: DatabaseService.getOrdenes(),
        productos: DatabaseService.getAllProductos(),
        marcas: DatabaseService.getMarcas(),
        colores: DatabaseService.getColores(),
        plantillas: DatabaseService.getPlantillas(),
        configuracion: DatabaseService.getConfiguracion()
      };

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const fileName = `stickerapp_data_${timestamp}.json`;
      const fullPath = outputPath 
        ? path.join(outputPath, fileName)
        : path.join(app.getPath('downloads'), fileName);

      fs.writeFileSync(fullPath, JSON.stringify(data, null, 2), 'utf8');

      return {
        success: true,
        path: fullPath,
        stats: {
          clientes: data.clientes.length,
          ordenes: data.ordenes.length,
          productos: data.productos.length,
          marcas: data.marcas.length,
          colores: data.colores.length,
          plantillas: data.plantillas.length
        }
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Importa datos desde JSON
   */
  async importDataFromJson(jsonPath, DatabaseService) {
    try {
      const content = fs.readFileSync(jsonPath, 'utf8');
      const data = JSON.parse(content);

      if (!data.version) {
        throw new Error('Archivo JSON inválido: falta información de versión');
      }

      const stats = {
        clientes: 0,
        ordenes: 0,
        productos: 0,
        marcas: 0,
        colores: 0
      };

      // Importar marcas
      if (data.marcas?.length > 0) {
        for (const marca of data.marcas) {
          try {
            DatabaseService.createMarca({ nombre: marca.nombre, color_header: marca.color_header });
            stats.marcas++;
          } catch (e) { /* Ignorar duplicados */ }
        }
      }

      // Importar colores
      if (data.colores?.length > 0) {
        for (const color of data.colores) {
          try {
            DatabaseService.createColor({ nombre: color.nombre, hex_code: color.hex_code });
            stats.colores++;
          } catch (e) { /* Ignorar duplicados */ }
        }
      }

      // Importar clientes
      if (data.clientes?.length > 0) {
        for (const cliente of data.clientes) {
          try {
            DatabaseService.createCliente({
              nombre: cliente.nombre,
              telefono: cliente.telefono,
              direccion: cliente.direccion,
              email: cliente.email,
              notas: cliente.notas
            });
            stats.clientes++;
          } catch (e) { /* Ignorar duplicados */ }
        }
      }

      return {
        success: true,
        stats,
        message: `Importados: ${stats.marcas} marcas, ${stats.colores} colores, ${stats.clientes} clientes`
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Utilidades
  copyDirectory(src, dest) {
    const entries = fs.readdirSync(src, { withFileTypes: true });
    
    for (const entry of entries) {
      const srcPath = path.join(src, entry.name);
      const destPath = path.join(dest, entry.name);
      
      if (entry.isDirectory()) {
        fs.mkdirSync(destPath, { recursive: true });
        this.copyDirectory(srcPath, destPath);
      } else {
        fs.copyFileSync(srcPath, destPath);
      }
    }
  }

  removeDirectory(dir) {
    if (fs.existsSync(dir)) {
      fs.readdirSync(dir).forEach(file => {
        const curPath = path.join(dir, file);
        if (fs.lstatSync(curPath).isDirectory()) {
          this.removeDirectory(curPath);
        } else {
          fs.unlinkSync(curPath);
        }
      });
      fs.rmdirSync(dir);
    }
  }

  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

module.exports = new BackupService();
