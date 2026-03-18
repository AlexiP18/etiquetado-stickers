const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { app } = require('electron');

class ImageService {
  constructor() {
    this.imagesPath = null;
    this.sketchesPath = null;
  }

  getBasePath() {
    const isDev = process.env.NODE_ENV !== 'production';
    return isDev 
      ? path.join(__dirname, '../../data')
      : path.join(app.getPath('userData'), 'data');
  }

  ensureDirectories() {
    const basePath = this.getBasePath();
    this.imagesPath = path.join(basePath, 'images');
    this.sketchesPath = path.join(basePath, 'sketches');

    if (!fs.existsSync(this.imagesPath)) {
      fs.mkdirSync(this.imagesPath, { recursive: true });
    }
    if (!fs.existsSync(this.sketchesPath)) {
      fs.mkdirSync(this.sketchesPath, { recursive: true });
    }
  }

  /**
   * Guarda una imagen sin pérdida de calidad
   * @param {string} sourcePath - Ruta de la imagen origen
   * @param {string} codigo - Código del modelo
   * @returns {Object} - Información de la imagen guardada
   */
  async saveImage(sourcePath, codigo) {
    this.ensureDirectories();

    // Leer archivo original
    const buffer = fs.readFileSync(sourcePath);
    
    // Calcular hash para verificación de integridad
    const hash = crypto.createHash('sha256').update(buffer).digest('hex');
    
    // Obtener extensión original (mantener formato)
    const ext = path.extname(sourcePath).toLowerCase();
    const allowedExts = ['.png', '.jpg', '.jpeg', '.bmp', '.webp', '.tiff'];
    
    if (!allowedExts.includes(ext)) {
      throw new Error(`Formato de imagen no soportado: ${ext}`);
    }

    // Para máxima calidad, convertir a PNG si no lo es
    const finalExt = ext === '.jpg' || ext === '.jpeg' ? ext : '.png';
    const filename = `${codigo}${finalExt}`;
    const destPath = path.join(this.imagesPath, filename);

    // Copiar archivo manteniendo calidad original
    fs.copyFileSync(sourcePath, destPath);

    // Obtener dimensiones (básico sin dependencia externa)
    const dimensions = this.getImageDimensions(destPath);
    
    // Convertir a base64 para visualización en frontend
    const base64 = buffer.toString('base64');
    const mimeType = this.getMimeType(finalExt);

    return {
      codigo_modelo: codigo,
      path_original: destPath,
      path_sketch: null,
      formato: finalExt.substring(1),
      hash_checksum: hash,
      width: dimensions.width,
      height: dimensions.height,
      data_base64: `data:${mimeType};base64,${base64}`
    };
  }

  /**
   * Obtiene dimensiones básicas de la imagen
   */
  getImageDimensions(imagePath) {
    try {
      const buffer = fs.readFileSync(imagePath);
      
      // PNG
      if (buffer[0] === 0x89 && buffer[1] === 0x50) {
        return {
          width: buffer.readUInt32BE(16),
          height: buffer.readUInt32BE(20)
        };
      }
      
      // JPEG
      if (buffer[0] === 0xFF && buffer[1] === 0xD8) {
        let offset = 2;
        while (offset < buffer.length) {
          if (buffer[offset] !== 0xFF) break;
          const marker = buffer[offset + 1];
          if (marker === 0xC0 || marker === 0xC2) {
            return {
              height: buffer.readUInt16BE(offset + 5),
              width: buffer.readUInt16BE(offset + 7)
            };
          }
          offset += 2 + buffer.readUInt16BE(offset + 2);
        }
      }
      
      return { width: 0, height: 0 };
    } catch (error) {
      return { width: 0, height: 0 };
    }
  }

  /**
   * Obtiene la ruta de la imagen por código
   */
  getImageByCode(codigo) {
    this.ensureDirectories();
    
    const extensions = ['.png', '.jpg', '.jpeg', '.bmp', '.webp'];
    
    for (const ext of extensions) {
      const imagePath = path.join(this.imagesPath, `${codigo}${ext}`);
      if (fs.existsSync(imagePath)) {
        // Retornar como data URL para mostrar en el frontend
        const buffer = fs.readFileSync(imagePath);
        const base64 = buffer.toString('base64');
        const mimeType = this.getMimeType(ext);
        return {
          path: imagePath,
          dataUrl: `data:${mimeType};base64,${base64}`,
          exists: true
        };
      }
    }
    
    return { path: null, dataUrl: null, exists: false };
  }

  /**
   * Obtiene la ruta del sketch por código
   */
  getSketchByCode(codigo) {
    this.ensureDirectories();
    
    const sketchPath = path.join(this.sketchesPath, `${codigo}_sketch.png`);
    if (fs.existsSync(sketchPath)) {
      const buffer = fs.readFileSync(sketchPath);
      const base64 = buffer.toString('base64');
      return {
        path: sketchPath,
        dataUrl: `data:image/png;base64,${base64}`,
        exists: true
      };
    }
    
    return { path: null, dataUrl: null, exists: false };
  }

  /**
   * Elimina imagen y sketch asociado
   */
  deleteImage(codigo) {
    this.ensureDirectories();
    
    const extensions = ['.png', '.jpg', '.jpeg', '.bmp', '.webp'];
    
    // Eliminar imagen original
    for (const ext of extensions) {
      const imagePath = path.join(this.imagesPath, `${codigo}${ext}`);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
        break;
      }
    }
    
    // Eliminar sketch si existe
    const sketchPath = path.join(this.sketchesPath, `${codigo}_sketch.png`);
    if (fs.existsSync(sketchPath)) {
      fs.unlinkSync(sketchPath);
    }
    
    return true;
  }

  /**
   * Verifica integridad de imagen
   */
  verifyImageIntegrity(imagePath, expectedHash) {
    try {
      const buffer = fs.readFileSync(imagePath);
      const hash = crypto.createHash('sha256').update(buffer).digest('hex');
      return hash === expectedHash;
    } catch (error) {
      return false;
    }
  }

  getMimeType(ext) {
    const mimeTypes = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.bmp': 'image/bmp',
      '.webp': 'image/webp',
      '.tiff': 'image/tiff'
    };
    return mimeTypes[ext] || 'image/png';
  }

  /**
   * Lista todas las imágenes disponibles
   */
  listAllImages() {
    this.ensureDirectories();
    
    const images = [];
    const files = fs.readdirSync(this.imagesPath);
    
    for (const file of files) {
      const ext = path.extname(file).toLowerCase();
      if (['.png', '.jpg', '.jpeg', '.bmp', '.webp'].includes(ext)) {
        const codigo = path.basename(file, ext);
        images.push({
          codigo,
          filename: file,
          path: path.join(this.imagesPath, file)
        });
      }
    }
    
    return images;
  }
}

module.exports = new ImageService();
