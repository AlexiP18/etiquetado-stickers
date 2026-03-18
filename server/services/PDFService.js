const { jsPDF } = require('jspdf');
const fs = require('fs');
const path = require('path');
const { app } = require('electron');
const DatabaseService = require('./DatabaseService');
const ImageService = require('./ImageService');

class PDFService {
  constructor() {
    this.outputPath = null;
  }

  getBasePath() {
    const isDev = process.env.NODE_ENV !== 'production';
    return isDev 
      ? path.join(__dirname, '../../data')
      : path.join(app.getPath('userData'), 'data');
  }

  ensureDirectories() {
    const basePath = this.getBasePath();
    this.outputPath = path.join(basePath, 'output');

    if (!fs.existsSync(this.outputPath)) {
      fs.mkdirSync(this.outputPath, { recursive: true });
    }
  }

  /**
   * Genera PDF de etiquetas
   * @param {Array} data - Datos de productos
   * @param {string} tipo - Tipo de etiqueta ('caja' o 'etiquetado')
   * @param {number} plantillaId - ID de la plantilla a usar
   */
  async generatePDF(data, tipo, plantillaId = null) {
    this.ensureDirectories();

    try {
      // Obtener plantilla
      let plantilla = null;
      if (plantillaId) {
        plantilla = DatabaseService.getPlantillaById(plantillaId);
      }
      
      if (!plantilla) {
        // Usar plantilla por defecto según tipo
        const plantillas = DatabaseService.getPlantillas();
        plantilla = plantillas.find(p => p.tipo === tipo);
      }

      if (!plantilla) {
        throw new Error('No se encontró una plantilla válida');
      }

      const config = JSON.parse(plantilla.config_json);
      const anchoMm = plantilla.ancho_mm || 70;
      const altoMm = plantilla.alto_mm || 40;

      // Crear PDF en A4
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pageWidth = 210; // A4 width
      const pageHeight = 297; // A4 height
      const margin = 5;

      // Calcular cuántas etiquetas caben por página
      const etiquetasPorFila = Math.floor((pageWidth - 2 * margin) / anchoMm);
      const etiquetasPorColumna = Math.floor((pageHeight - 2 * margin) / altoMm);
      const etiquetasPorPagina = etiquetasPorFila * etiquetasPorColumna;

      // Obtener paleta de colores
      const colores = DatabaseService.getColores();
      const colorMap = {};
      colores.forEach(c => {
        colorMap[c.nombre.toUpperCase()] = c.hex_code;
      });

      // Generar etiquetas
      let etiquetaIndex = 0;
      
      if (tipo === 'caja') {
        // Para etiquetas de caja: una por cada producto con cada talla
        for (const producto of data) {
          for (let talla = 21; talla <= 43; talla++) {
            const cantidad = producto[`talla_${talla}`] || 0;
            for (let i = 0; i < cantidad; i++) {
              if (etiquetaIndex > 0 && etiquetaIndex % etiquetasPorPagina === 0) {
                doc.addPage();
              }

              const posEnPagina = etiquetaIndex % etiquetasPorPagina;
              const col = posEnPagina % etiquetasPorFila;
              const row = Math.floor(posEnPagina / etiquetasPorFila);
              
              const x = margin + col * anchoMm;
              const y = margin + row * altoMm;

              this.drawEtiquetaCaja(doc, x, y, anchoMm, altoMm, producto, talla, config, colorMap);
              etiquetaIndex++;
            }
          }
        }
      } else {
        // Para etiquetas de material: dos por cada par (izquierdo y derecho)
        for (const producto of data) {
          for (let talla = 21; talla <= 43; talla++) {
            const cantidad = producto[`talla_${talla}`] || 0;
            for (let i = 0; i < cantidad * 2; i++) { // x2 para cada par
              if (etiquetaIndex > 0 && etiquetaIndex % etiquetasPorPagina === 0) {
                doc.addPage();
              }

              const posEnPagina = etiquetaIndex % etiquetasPorPagina;
              const col = posEnPagina % etiquetasPorFila;
              const row = Math.floor(posEnPagina / etiquetasPorFila);
              
              const x = margin + col * anchoMm;
              const y = margin + row * altoMm;

              this.drawEtiquetaMaterial(doc, x, y, anchoMm, altoMm, producto, talla, config);
              etiquetaIndex++;
            }
          }
        }
      }

      // Generar buffer del PDF
      const pdfBuffer = doc.output('arraybuffer');
      
      return {
        success: true,
        buffer: Buffer.from(pdfBuffer),
        totalEtiquetas: etiquetaIndex,
        totalPaginas: Math.ceil(etiquetaIndex / etiquetasPorPagina)
      };
    } catch (error) {
      console.error('Error al generar PDF:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Dibuja una etiqueta de caja
   */
  drawEtiquetaCaja(doc, x, y, w, h, producto, talla, config, colorMap) {
    // Borde de la etiqueta
    doc.setDrawColor(0);
    doc.setLineWidth(0.3);
    doc.rect(x, y, w, h);

    const headerH = h * 0.26;
    const codeH = h * 0.14;
    const middleH = h * 0.50;
    const footerH = h - headerH - codeH - middleH;

    // Header con color de marca
    const marcaColor = producto.marca_color || '#1a1a2e';
    doc.setFillColor(marcaColor);
    doc.rect(x, y, w, headerH, 'F');

    // Logo/Marca en header
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(producto.marca || producto.marca_nombre || '', x + w/2, y + headerH/2 + 2, { align: 'center' });

    // Código del modelo
    doc.setFillColor(240, 240, 240);
    doc.rect(x, y + headerH, w, codeH, 'F');
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(9);
    doc.text(producto.codigo || '', x + w/2, y + headerH + codeH/2 + 2, { align: 'center' });

    // Sección media (3 columnas)
    const middleY = y + headerH + codeH;
    const colW = w / 3;

    // Columna 1: Foto (placeholder)
    doc.setFillColor(250, 250, 250);
    doc.rect(x, middleY, colW, middleH, 'F');
    doc.setFontSize(6);
    doc.setTextColor(150, 150, 150);
    doc.text('IMAGEN', x + colW/2, middleY + middleH/2, { align: 'center' });

    // Columna 2: Color
    const colorName = (producto.color || '').toUpperCase();
    const colorHex = colorMap[colorName] || '#CCCCCC';
    doc.setFillColor(colorHex);
    doc.rect(x + colW, middleY + 2, colW - 4, middleH - 4, 'F');
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(6);
    doc.text(colorName, x + colW + (colW-4)/2 + 2, middleY + middleH - 3, { align: 'center' });

    // Columna 3: Talla
    doc.setFillColor(255, 255, 255);
    doc.rect(x + 2*colW, middleY, colW, middleH);
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text(String(talla), x + 2*colW + colW/2, middleY + middleH/2 + 5, { align: 'center' });

    // Footer
    const footerY = y + h - footerH;
    doc.setFillColor(30, 30, 30);
    doc.rect(x, footerY, w, footerH, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(5);
    doc.setFont('helvetica', 'normal');
    doc.text('HECHO EN ECUADOR', x + w/2, footerY + footerH/2 + 1, { align: 'center' });
  }

  /**
   * Dibuja una etiqueta de material/etiquetado
   */
  drawEtiquetaMaterial(doc, x, y, w, h, producto, talla, config) {
    // Borde
    doc.setDrawColor(0);
    doc.setLineWidth(0.2);
    doc.rect(x, y, w, h);

    // Header
    doc.setFillColor(0, 0, 0);
    doc.rect(x, y, w, 5, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(6);
    doc.setFont('helvetica', 'bold');
    doc.text('INFORMACIÓN DEL PRODUCTO', x + w/2, y + 3.5, { align: 'center' });

    // Talla grande
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text(String(talla), x + w/2, y + 15, { align: 'center' });

    // Línea separadora
    doc.setDrawColor(200, 200, 200);
    doc.line(x + 3, y + 18, x + w - 3, y + 18);

    // Materiales
    const materiales = [
      { label: 'CAPELLADA', value: producto.capellada || 'CUERO', icon: '👟' },
      { label: 'FORRO', value: producto.forro || 'TEXTIL', icon: '🧵' },
      { label: 'SUELA', value: producto.suela || 'CAUCHO', icon: '👣' },
    ];

    let matY = y + 22;
    doc.setFontSize(5);
    materiales.forEach(mat => {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(100, 100, 100);
      doc.text(mat.label, x + 3, matY);
      
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(0, 0, 0);
      doc.text(mat.value.toUpperCase(), x + w - 3, matY, { align: 'right' });
      
      matY += 4;
    });

    // Footer
    doc.setFillColor(245, 245, 245);
    doc.rect(x, y + h - 8, w, 8, 'F');
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(4);
    doc.setFont('helvetica', 'normal');
    doc.text('HECHO EN ECUADOR', x + w/2, y + h - 5, { align: 'center' });
    doc.text('Elaborado por: Alex Poaquiza', x + w/2, y + h - 2.5, { align: 'center' });
  }

  /**
   * Genera preview del PDF como imagen base64
   */
  async generatePreview(data, tipo, plantillaId = null) {
    const result = await this.generatePDF(data, tipo, plantillaId);
    
    if (!result.success) {
      return result;
    }

    // Retornar el buffer para que el frontend lo renderice
    return {
      success: true,
      pdfBase64: result.buffer.toString('base64'),
      totalEtiquetas: result.totalEtiquetas,
      totalPaginas: result.totalPaginas
    };
  }

  /**
   * Guarda el PDF en disco
   */
  savePDF(pdfBuffer, filePath) {
    try {
      fs.writeFileSync(filePath, Buffer.from(pdfBuffer));
      return { success: true, path: filePath };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

module.exports = new PDFService();
