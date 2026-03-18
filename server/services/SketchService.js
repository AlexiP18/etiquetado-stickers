const fs = require('fs');
const path = require('path');
const { app } = require('electron');

/**
 * Servicio para convertir imágenes de zapatos a estilo sketch/dibujo de líneas
 * Implementación sin dependencias externas pesadas usando procesamiento de imagen básico
 */
class SketchService {
  constructor() {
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
    this.sketchesPath = path.join(basePath, 'sketches');

    if (!fs.existsSync(this.sketchesPath)) {
      fs.mkdirSync(this.sketchesPath, { recursive: true });
    }
  }

  /**
   * Convierte una imagen a estilo sketch usando detección de bordes
   * Esta es una implementación JavaScript pura que se puede mejorar con OpenCV.js
   * @param {string} imagePath - Ruta de la imagen original
   * @returns {Object} - Información del sketch generado
   */
  async convertToSketch(imagePath) {
    this.ensureDirectories();

    const codigo = path.basename(imagePath, path.extname(imagePath));
    const sketchPath = path.join(this.sketchesPath, `${codigo}_sketch.png`);

    try {
      // Por ahora, crearemos un placeholder y la conversión real
      // se hará en el frontend con canvas o con OpenCV.js
      
      // Retornar info para procesamiento en frontend
      return {
        originalPath: imagePath,
        sketchPath: sketchPath,
        codigo: codigo,
        processInFrontend: true,
        // Configuración para el algoritmo de detección de bordes
        edgeDetectionConfig: {
          algorithm: 'canny',
          lowThreshold: 50,
          highThreshold: 150,
          gaussianBlur: 5,
          invertColors: true,
          lineThickness: 1
        }
      };
    } catch (error) {
      console.error('Error al convertir imagen a sketch:', error);
      throw error;
    }
  }

  /**
   * Guarda el sketch procesado desde el frontend
   * @param {string} codigo - Código del modelo
   * @param {string} base64Data - Datos de la imagen en base64
   */
  async saveSketch(codigo, base64Data) {
    this.ensureDirectories();

    const sketchPath = path.join(this.sketchesPath, `${codigo}_sketch.png`);
    
    // Remover el prefijo del data URL si existe
    const base64Image = base64Data.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Image, 'base64');
    
    fs.writeFileSync(sketchPath, buffer);
    
    return {
      path: sketchPath,
      codigo: codigo,
      success: true
    };
  }

  /**
   * Obtiene el sketch de un modelo si existe
   */
  getSketch(codigo) {
    this.ensureDirectories();
    
    const sketchPath = path.join(this.sketchesPath, `${codigo}_sketch.png`);
    
    if (fs.existsSync(sketchPath)) {
      const buffer = fs.readFileSync(sketchPath);
      return {
        exists: true,
        path: sketchPath,
        dataUrl: `data:image/png;base64,${buffer.toString('base64')}`
      };
    }
    
    return { exists: false, path: null, dataUrl: null };
  }

  /**
   * Elimina el sketch de un modelo
   */
  deleteSketch(codigo) {
    this.ensureDirectories();
    
    const sketchPath = path.join(this.sketchesPath, `${codigo}_sketch.png`);
    
    if (fs.existsSync(sketchPath)) {
      fs.unlinkSync(sketchPath);
      return true;
    }
    
    return false;
  }
}

module.exports = new SketchService();
