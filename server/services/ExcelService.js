const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

class ExcelService {
  constructor() {
    // Columnas estándar del Excel
    this.standardColumns = [
      'N° ORDEN', 'CLIENTE', 'CÓDIGO', 'COLOR', 'MARCA', 
      'CAPELLADA', 'FORRO', 'SUELA',
      '21', '22', '23', '24', '25', '26', '27', '28', '29', '30',
      '31', '32', '33', '34', '35', '36', '37', '38', '39', '40',
      '41', '42', '43'
    ];
  }

  /**
   * Importa datos desde un archivo Excel
   * @param {string} filePath - Ruta del archivo Excel
   * @returns {Object} - Datos importados y metadatos
   */
  importExcel(filePath) {
    try {
      const workbook = XLSX.readFile(filePath, { cellDates: true });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      
      // Convertir a JSON
      const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      
      if (rawData.length < 2) {
        throw new Error('El archivo Excel está vacío o no tiene datos');
      }

      // Primera fila son los encabezados
      const headers = rawData[0].map(h => String(h).trim().toUpperCase());
      const rows = rawData.slice(1);

      // Mapear las columnas
      const columnMap = this.mapColumns(headers);
      
      // Procesar filas
      const productos = rows
        .filter(row => row.some(cell => cell !== null && cell !== undefined && cell !== ''))
        .map((row, index) => {
          const producto = {
            _rowIndex: index + 2, // Para referencia del usuario (fila Excel)
            codigo: this.getCellValue(row, columnMap['CÓDIGO']) || this.getCellValue(row, columnMap['CODIGO']) || '',
            color: this.getCellValue(row, columnMap['COLOR']) || '',
            marca: this.getCellValue(row, columnMap['MARCA']) || '',
            capellada: this.getCellValue(row, columnMap['CAPELLADA']) || '',
            forro: this.getCellValue(row, columnMap['FORRO']) || '',
            suela: this.getCellValue(row, columnMap['SUELA']) || '',
            numero_orden: this.getCellValue(row, columnMap['N° ORDEN']) || this.getCellValue(row, columnMap['ORDEN']) || '',
            cliente: this.getCellValue(row, columnMap['CLIENTE']) || '',
          };

          // Procesar tallas
          for (let talla = 21; talla <= 43; talla++) {
            const value = this.getCellValue(row, columnMap[String(talla)]);
            producto[`talla_${talla}`] = this.parseNumber(value);
          }

          // Calcular total
          producto.total = Object.keys(producto)
            .filter(k => k.startsWith('talla_'))
            .reduce((sum, k) => sum + (producto[k] || 0), 0);

          return producto;
        });

      return {
        success: true,
        filename: path.basename(filePath),
        totalRows: productos.length,
        columns: headers,
        productos: productos,
        warnings: this.validateData(productos)
      };
    } catch (error) {
      console.error('Error al importar Excel:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Mapea los encabezados del Excel a las columnas estándar
   */
  mapColumns(headers) {
    const map = {};
    const aliases = {
      'CÓDIGO': ['CODIGO', 'COD', 'COD.', 'MODELO', 'REF', 'REFERENCIA'],
      'N° ORDEN': ['ORDEN', 'NO. ORDEN', 'NUM ORDEN', 'NUMERO ORDEN', 'N ORDEN', 'PEDIDO'],
      'CLIENTE': ['NOMBRE CLIENTE', 'NOMBRE'],
      'COLOR': ['COLORES', 'COL'],
      'MARCA': ['BRAND', 'MARCAS'],
      'CAPELLADA': ['UPPER', 'MATERIAL CAPELLADA'],
      'FORRO': ['LINING', 'MATERIAL FORRO'],
      'SUELA': ['SOLE', 'MATERIAL SUELA', 'PLANTA']
    };

    headers.forEach((header, index) => {
      const normalizedHeader = header.toUpperCase().trim();
      
      // Buscar coincidencia directa
      if (this.standardColumns.includes(normalizedHeader)) {
        map[normalizedHeader] = index;
        return;
      }

      // Buscar en aliases
      for (const [standard, aliasList] of Object.entries(aliases)) {
        if (aliasList.includes(normalizedHeader)) {
          map[standard] = index;
          return;
        }
      }

      // Verificar si es una talla (número entre 21 y 43)
      const num = parseInt(normalizedHeader);
      if (num >= 21 && num <= 43) {
        map[String(num)] = index;
      }
    });

    return map;
  }

  getCellValue(row, index) {
    if (index === undefined || index === null) return null;
    const value = row[index];
    if (value === undefined || value === null) return null;
    return String(value).trim();
  }

  parseNumber(value) {
    if (value === null || value === undefined || value === '') return 0;
    const num = parseInt(value, 10);
    return isNaN(num) ? 0 : Math.max(0, num);
  }

  /**
   * Valida los datos importados y retorna advertencias
   */
  validateData(productos) {
    const warnings = [];

    productos.forEach((p, index) => {
      if (!p.codigo) {
        warnings.push(`Fila ${p._rowIndex}: Código de modelo vacío`);
      }
      if (p.total === 0) {
        warnings.push(`Fila ${p._rowIndex}: Sin cantidades de tallas`);
      }
    });

    // Buscar códigos duplicados
    const codigos = productos.map(p => p.codigo).filter(c => c);
    const duplicados = codigos.filter((item, index) => codigos.indexOf(item) !== index);
    if (duplicados.length > 0) {
      warnings.push(`Códigos duplicados encontrados: ${[...new Set(duplicados)].join(', ')}`);
    }

    return warnings;
  }

  /**
   * Exporta datos a Excel
   */
  exportExcel(data, filePath) {
    try {
      const workbook = XLSX.utils.book_new();
      
      // Preparar datos para exportación
      const exportData = data.map(item => {
        const row = {
          'N° ORDEN': item.numero_orden || '',
          'CLIENTE': item.cliente || '',
          'CÓDIGO': item.codigo || '',
          'COLOR': item.color || '',
          'MARCA': item.marca || item.marca_nombre || '',
          'CAPELLADA': item.capellada || '',
          'FORRO': item.forro || '',
          'SUELA': item.suela || '',
        };

        // Agregar tallas
        for (let talla = 21; talla <= 43; talla++) {
          row[String(talla)] = item[`talla_${talla}`] || 0;
        }

        row['TOTAL'] = item.total || item.total_pares || 0;

        return row;
      });

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      
      // Ajustar anchos de columna
      const colWidths = [
        { wch: 12 }, // N° ORDEN
        { wch: 20 }, // CLIENTE
        { wch: 15 }, // CÓDIGO
        { wch: 12 }, // COLOR
        { wch: 15 }, // MARCA
        { wch: 12 }, // CAPELLADA
        { wch: 10 }, // FORRO
        { wch: 12 }, // SUELA
        ...Array(23).fill({ wch: 5 }), // Tallas
        { wch: 8 }, // TOTAL
      ];
      worksheet['!cols'] = colWidths;

      XLSX.utils.book_append_sheet(workbook, worksheet, 'Órdenes');
      XLSX.writeFile(workbook, filePath);

      return { success: true, path: filePath };
    } catch (error) {
      console.error('Error al exportar Excel:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Crea una plantilla Excel vacía
   */
  createTemplate(filePath) {
    try {
      const workbook = XLSX.utils.book_new();
      
      // Crear fila de ejemplo
      const templateData = [{
        'N° ORDEN': '001',
        'CLIENTE': 'Cliente Ejemplo',
        'CÓDIGO': 'MOD-001',
        'COLOR': 'NEGRO',
        'MARCA': 'MARCA EJEMPLO',
        'CAPELLADA': 'CUERO',
        'FORRO': 'TEXTIL',
        'SUELA': 'CAUCHO',
        '21': 0, '22': 0, '23': 0, '24': 0, '25': 0, '26': 0, '27': 0,
        '28': 0, '29': 0, '30': 0, '31': 0, '32': 0, '33': 0, '34': 0,
        '35': 2, '36': 3, '37': 4, '38': 3, '39': 2, '40': 1, '41': 0,
        '42': 0, '43': 0,
      }];

      const worksheet = XLSX.utils.json_to_sheet(templateData);
      
      // Ajustar anchos
      const colWidths = [
        { wch: 12 }, { wch: 20 }, { wch: 15 }, { wch: 12 },
        { wch: 15 }, { wch: 12 }, { wch: 10 }, { wch: 12 },
        ...Array(23).fill({ wch: 5 })
      ];
      worksheet['!cols'] = colWidths;

      XLSX.utils.book_append_sheet(workbook, worksheet, 'Plantilla');
      XLSX.writeFile(workbook, filePath);

      return { success: true, path: filePath };
    } catch (error) {
      console.error('Error al crear plantilla:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new ExcelService();
