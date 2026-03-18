const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const { app } = require('electron');

class DatabaseService {
  constructor() {
    this.db = null;
  }

  getDbPath() {
    // En desarrollo usar carpeta local, en producción usar userData
    const isDev = process.env.NODE_ENV !== 'production';
    const basePath = isDev 
      ? path.join(__dirname, '../../data')
      : path.join(app.getPath('userData'), 'data');
    
    if (!fs.existsSync(basePath)) {
      fs.mkdirSync(basePath, { recursive: true });
    }
    
    return path.join(basePath, 'stickerapp.db');
  }

  async initialize() {
    const dbPath = this.getDbPath();
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    
    this.createTables();
    this.runMigrations();
    console.log('✅ Base de datos inicializada:', dbPath);
    return true;
  }
  
  runMigrations() {
    // Migration: Make orden_id nullable in productos table
    try {
      // Check if we need to migrate (if orden_id is NOT NULL)
      const tableInfo = this.db.prepare("PRAGMA table_info(productos)").all();
      const ordenIdCol = tableInfo.find(col => col.name === 'orden_id');
      
      if (ordenIdCol && ordenIdCol.notnull === 1) {
        console.log('Running migration: Making orden_id nullable...');
        
        // SQLite doesn't support ALTER COLUMN, so we need to recreate the table
        this.db.exec(`
          -- Create new table with nullable orden_id
          CREATE TABLE IF NOT EXISTS productos_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            orden_id INTEGER,
            codigo TEXT NOT NULL,
            color TEXT,
            marca_id INTEGER,
            capellada TEXT,
            forro TEXT,
            suela TEXT,
            imagen_original TEXT,
            imagen_sketch TEXT,
            talla_21 INTEGER DEFAULT 0,
            talla_22 INTEGER DEFAULT 0,
            talla_23 INTEGER DEFAULT 0,
            talla_24 INTEGER DEFAULT 0,
            talla_25 INTEGER DEFAULT 0,
            talla_26 INTEGER DEFAULT 0,
            talla_27 INTEGER DEFAULT 0,
            talla_28 INTEGER DEFAULT 0,
            talla_29 INTEGER DEFAULT 0,
            talla_30 INTEGER DEFAULT 0,
            talla_31 INTEGER DEFAULT 0,
            talla_32 INTEGER DEFAULT 0,
            talla_33 INTEGER DEFAULT 0,
            talla_34 INTEGER DEFAULT 0,
            talla_35 INTEGER DEFAULT 0,
            talla_36 INTEGER DEFAULT 0,
            talla_37 INTEGER DEFAULT 0,
            talla_38 INTEGER DEFAULT 0,
            talla_39 INTEGER DEFAULT 0,
            talla_40 INTEGER DEFAULT 0,
            talla_41 INTEGER DEFAULT 0,
            talla_42 INTEGER DEFAULT 0,
            talla_43 INTEGER DEFAULT 0,
            total_pares INTEGER GENERATED ALWAYS AS (
              talla_21 + talla_22 + talla_23 + talla_24 + talla_25 + talla_26 + talla_27 +
              talla_28 + talla_29 + talla_30 + talla_31 + talla_32 + talla_33 + talla_34 +
              talla_35 + talla_36 + talla_37 + talla_38 + talla_39 + talla_40 + talla_41 +
              talla_42 + talla_43
            ) STORED,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (orden_id) REFERENCES ordenes(id) ON DELETE CASCADE,
            FOREIGN KEY (marca_id) REFERENCES marcas(id) ON DELETE SET NULL
          );
          
          -- Copy data from old table
          INSERT INTO productos_new (id, orden_id, codigo, color, marca_id, capellada, forro, suela, 
            imagen_original, imagen_sketch, talla_21, talla_22, talla_23, talla_24, talla_25, 
            talla_26, talla_27, talla_28, talla_29, talla_30, talla_31, talla_32, talla_33, 
            talla_34, talla_35, talla_36, talla_37, talla_38, talla_39, talla_40, talla_41, 
            talla_42, talla_43, created_at, updated_at)
          SELECT id, orden_id, codigo, color, marca_id, capellada, forro, suela,
            imagen_original, imagen_sketch, talla_21, talla_22, talla_23, talla_24, talla_25, 
            talla_26, talla_27, talla_28, talla_29, talla_30, talla_31, talla_32, talla_33, 
            talla_34, talla_35, talla_36, talla_37, talla_38, talla_39, talla_40, talla_41, 
            talla_42, talla_43, created_at, updated_at
          FROM productos;
          
          -- Drop old table and rename new one
          DROP TABLE productos;
          ALTER TABLE productos_new RENAME TO productos;
        `);
        
        console.log('✅ Migration completed: orden_id is now nullable');
      }
      
      // Migration 2: Add imagen_id column to productos table
      const hasImagenId = tableInfo.find(col => col.name === 'imagen_id');
      if (!hasImagenId) {
        console.log('Running migration: Adding imagen_id column...');
        this.db.exec(`ALTER TABLE productos ADD COLUMN imagen_id INTEGER REFERENCES imagenes_new(id) ON DELETE SET NULL`);
        console.log('✅ Migration completed: imagen_id column added');
      }
      
      // Migration 3: Add nombre column to productos table
      const hasNombre = tableInfo.find(col => col.name === 'nombre');
      if (!hasNombre) {
        console.log('Running migration: Adding nombre column...');
        this.db.exec(`ALTER TABLE productos ADD COLUMN nombre TEXT`);
        console.log('✅ Migration completed: nombre column added');
      }
      
      // Migration 4: Add descripcion column to productos table
      const hasDescripcion = tableInfo.find(col => col.name === 'descripcion');
      if (!hasDescripcion) {
        console.log('Running migration: Adding descripcion column...');
        this.db.exec(`ALTER TABLE productos ADD COLUMN descripcion TEXT`);
        console.log('✅ Migration completed: descripcion column added');
      }
      
      // Migration 5: Add imagen_fondo to plantillas table
      const plantillasInfo = this.db.prepare("PRAGMA table_info(plantillas)").all();
      const hasImagenFondo = plantillasInfo.find(col => col.name === 'imagen_fondo');
      if (!hasImagenFondo) {
        console.log('Running migration: Adding imagen_fondo column to plantillas...');
        this.db.exec(`ALTER TABLE plantillas ADD COLUMN imagen_fondo TEXT`);
        console.log('✅ Migration completed: imagen_fondo column added to plantillas');
      }
    } catch (error) {
      console.error('Migration error:', error.message);
    }
  }

  createTables() {
    // Tabla de Clientes
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS clientes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        telefono TEXT,
        direccion TEXT,
        email TEXT,
        notas TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabla de Órdenes
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS ordenes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        numero_orden TEXT UNIQUE NOT NULL,
        cliente_id INTEGER,
        fecha_creacion DATE DEFAULT CURRENT_DATE,
        fecha_entrega DATE,
        estado TEXT DEFAULT 'pendiente' CHECK(estado IN ('pendiente', 'en_proceso', 'completada', 'cancelada')),
        notas TEXT,
        total_pares INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE SET NULL
      )
    `);

    // Tabla de Marcas
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS marcas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT UNIQUE NOT NULL,
        logo_path TEXT,
        color_header TEXT DEFAULT '#000000',
        activo INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabla de Colores
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS colores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT UNIQUE NOT NULL,
        hex_code TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabla de Productos (líneas de una orden o catálogo)
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS productos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        orden_id INTEGER,
        codigo TEXT NOT NULL,
        color TEXT,
        marca_id INTEGER,
        capellada TEXT,
        forro TEXT,
        suela TEXT,
        imagen_original TEXT,
        imagen_sketch TEXT,
        talla_21 INTEGER DEFAULT 0,
        talla_22 INTEGER DEFAULT 0,
        talla_23 INTEGER DEFAULT 0,
        talla_24 INTEGER DEFAULT 0,
        talla_25 INTEGER DEFAULT 0,
        talla_26 INTEGER DEFAULT 0,
        talla_27 INTEGER DEFAULT 0,
        talla_28 INTEGER DEFAULT 0,
        talla_29 INTEGER DEFAULT 0,
        talla_30 INTEGER DEFAULT 0,
        talla_31 INTEGER DEFAULT 0,
        talla_32 INTEGER DEFAULT 0,
        talla_33 INTEGER DEFAULT 0,
        talla_34 INTEGER DEFAULT 0,
        talla_35 INTEGER DEFAULT 0,
        talla_36 INTEGER DEFAULT 0,
        talla_37 INTEGER DEFAULT 0,
        talla_38 INTEGER DEFAULT 0,
        talla_39 INTEGER DEFAULT 0,
        talla_40 INTEGER DEFAULT 0,
        talla_41 INTEGER DEFAULT 0,
        talla_42 INTEGER DEFAULT 0,
        talla_43 INTEGER DEFAULT 0,
        total_pares INTEGER GENERATED ALWAYS AS (
          talla_21 + talla_22 + talla_23 + talla_24 + talla_25 + talla_26 + talla_27 +
          talla_28 + talla_29 + talla_30 + talla_31 + talla_32 + talla_33 + talla_34 +
          talla_35 + talla_36 + talla_37 + talla_38 + talla_39 + talla_40 + talla_41 +
          talla_42 + talla_43
        ) STORED,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (orden_id) REFERENCES ordenes(id) ON DELETE CASCADE,
        FOREIGN KEY (marca_id) REFERENCES marcas(id) ON DELETE SET NULL
      )
    `);

    // Tabla de Imágenes (almacenamiento de referencias)
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS imagenes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        codigo_modelo TEXT UNIQUE NOT NULL,
        path_original TEXT NOT NULL,
        path_sketch TEXT,
        formato TEXT,
        hash_checksum TEXT,
        width INTEGER,
        height INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabla de Plantillas de Etiquetas
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS plantillas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        tipo TEXT NOT NULL CHECK(tipo IN ('caja', 'etiquetado', 'personalizado')),
        descripcion TEXT,
        config_json TEXT NOT NULL,
        preview_path TEXT,
        ancho_mm REAL DEFAULT 70,
        alto_mm REAL DEFAULT 40,
        activo INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabla de Configuración
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS configuracion (
        key TEXT PRIMARY KEY,
        value TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabla de Historial de Actividad
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS historial_actividad (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        entidad TEXT NOT NULL,
        entidad_id INTEGER,
        accion TEXT NOT NULL CHECK(accion IN ('crear', 'actualizar', 'eliminar', 'estado', 'exportar', 'importar', 'imprimir')),
        descripcion TEXT NOT NULL,
        datos_anteriores TEXT,
        datos_nuevos TEXT,
        usuario TEXT DEFAULT 'sistema',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Crear índices para mejorar rendimiento
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_ordenes_cliente ON ordenes(cliente_id);
      CREATE INDEX IF NOT EXISTS idx_ordenes_fecha ON ordenes(fecha_creacion);
      CREATE INDEX IF NOT EXISTS idx_ordenes_estado ON ordenes(estado);
      CREATE INDEX IF NOT EXISTS idx_productos_orden ON productos(orden_id);
      CREATE INDEX IF NOT EXISTS idx_productos_codigo ON productos(codigo);
      CREATE INDEX IF NOT EXISTS idx_imagenes_codigo ON imagenes(codigo_modelo);
      CREATE INDEX IF NOT EXISTS idx_historial_entidad ON historial_actividad(entidad, entidad_id);
      CREATE INDEX IF NOT EXISTS idx_historial_fecha ON historial_actividad(created_at);
    `);

    // Insertar plantillas por defecto si no existen
    this.insertDefaultPlantillas();
    this.insertDefaultColores();
  }

  insertDefaultPlantillas() {
    const count = this.db.prepare('SELECT COUNT(*) as count FROM plantillas').get();
    if (count.count === 0) {
      const insertPlantilla = this.db.prepare(`
        INSERT INTO plantillas (nombre, tipo, descripcion, config_json, ancho_mm, alto_mm)
        VALUES (?, ?, ?, ?, ?, ?)
      `);

      // Plantilla de Caja
      insertPlantilla.run(
        'Etiqueta Caja Estándar',
        'caja',
        'Etiqueta para exterior de caja con logo, foto y colores',
        JSON.stringify({
          layout: 'caja',
          sections: [
            { id: 'header', type: 'header', height: 26, showLogo: true, backgroundColor: 'dynamic' },
            { id: 'codigo', type: 'text', height: 16, field: 'codigo', fontSize: 12, fontWeight: 'bold' },
            { id: 'middle', type: 'row', height: 50, children: [
              { id: 'foto', type: 'image', width: 33, field: 'imagen' },
              { id: 'colores', type: 'colors', width: 34, field: 'color' },
              { id: 'talla', type: 'size', width: 33, field: 'talla' }
            ]},
            { id: 'footer', type: 'footer', height: 8 }
          ]
        }),
        66, 40
      );

      // Plantilla de Etiquetado Interior
      insertPlantilla.run(
        'Etiqueta Interior Material',
        'etiquetado',
        'Etiqueta interior con información de materiales',
        JSON.stringify({
          layout: 'etiquetado',
          sections: [
            { id: 'header', type: 'header', height: 15, text: 'INFORMACIÓN DEL PRODUCTO' },
            { id: 'talla', type: 'size-box', height: 25, field: 'talla' },
            { id: 'materiales', type: 'materials', height: 45, fields: ['capellada', 'forro', 'suela'] },
            { id: 'footer', type: 'footer', height: 15, text: 'HECHO EN ECUADOR' }
          ]
        }),
        35, 55
      );
    }
  }

  insertDefaultColores() {
    const count = this.db.prepare('SELECT COUNT(*) as count FROM colores').get();
    if (count.count === 0) {
      const insertColor = this.db.prepare('INSERT INTO colores (nombre, hex_code) VALUES (?, ?)');
      const coloresDefault = [
        ['NEGRO', '#000000'],
        ['BLANCO', '#FFFFFF'],
        ['ROJO', '#FF0000'],
        ['AZUL', '#0000FF'],
        ['VERDE', '#008000'],
        ['AMARILLO', '#FFFF00'],
        ['CAFE', '#8B4513'],
        ['GRIS', '#808080'],
        ['BEIGE', '#F5F5DC'],
        ['NARANJA', '#FFA500'],
        ['ROSADO', '#FFC0CB'],
        ['MORADO', '#800080'],
        ['CELESTE', '#87CEEB'],
        ['DORADO', '#FFD700'],
        ['PLATEADO', '#C0C0C0'],
      ];
      
      const insertMany = this.db.transaction((colores) => {
        for (const [nombre, hex] of colores) {
          insertColor.run(nombre, hex);
        }
      });
      insertMany(coloresDefault);
    }
  }

  // ==================== CLIENTES ====================
  getClientes() {
    return this.db.prepare('SELECT * FROM clientes ORDER BY nombre').all();
  }

  createCliente(data) {
    const stmt = this.db.prepare(`
      INSERT INTO clientes (nombre, telefono, direccion, email, notas)
      VALUES (@nombre, @telefono, @direccion, @email, @notas)
    `);
    const result = stmt.run(data);
    return { id: result.lastInsertRowid, ...data };
  }

  updateCliente(id, data) {
    const stmt = this.db.prepare(`
      UPDATE clientes SET 
        nombre = @nombre, telefono = @telefono, direccion = @direccion,
        email = @email, notas = @notas, updated_at = CURRENT_TIMESTAMP
      WHERE id = @id
    `);
    stmt.run({ ...data, id });
    return { id, ...data };
  }

  deleteCliente(id) {
    this.db.prepare('DELETE FROM clientes WHERE id = ?').run(id);
    return true;
  }

  // ==================== ÓRDENES ====================
  getOrdenes() {
    return this.db.prepare(`
      SELECT o.*, c.nombre as cliente_nombre,
        (SELECT SUM(total_pares) FROM productos WHERE orden_id = o.id) as total_pares_calc
      FROM ordenes o
      LEFT JOIN clientes c ON o.cliente_id = c.id
      ORDER BY o.created_at DESC
    `).all();
  }

  getOrdenById(id) {
    const orden = this.db.prepare(`
      SELECT o.*, c.nombre as cliente_nombre
      FROM ordenes o
      LEFT JOIN clientes c ON o.cliente_id = c.id
      WHERE o.id = ?
    `).get(id);
    
    if (orden) {
      orden.productos = this.getProductosByOrden(id);
    }
    return orden;
  }

  createOrden(data) {
    const stmt = this.db.prepare(`
      INSERT INTO ordenes (numero_orden, cliente_id, fecha_entrega, estado, notas)
      VALUES (@numero_orden, @cliente_id, @fecha_entrega, @estado, @notas)
    `);
    const result = stmt.run(data);
    return { id: result.lastInsertRowid, ...data };
  }

  updateOrden(id, data) {
    const stmt = this.db.prepare(`
      UPDATE ordenes SET 
        numero_orden = @numero_orden, cliente_id = @cliente_id, 
        fecha_entrega = @fecha_entrega, estado = @estado, notas = @notas,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = @id
    `);
    stmt.run({ ...data, id });
    return { id, ...data };
  }

  deleteOrden(id) {
    this.db.prepare('DELETE FROM ordenes WHERE id = ?').run(id);
    return true;
  }

  // ==================== PRODUCTOS ====================
  getProductosByOrden(ordenId) {
    return this.db.prepare(`
      SELECT p.*, m.nombre as marca_nombre, m.color_header as marca_color
      FROM productos p
      LEFT JOIN marcas m ON p.marca_id = m.id
      WHERE p.orden_id = ?
      ORDER BY p.id
    `).all(ordenId);
  }

  createProducto(data) {
    // Define valid columns for productos table
    const validColumns = [
      'orden_id', 'codigo', 'nombre', 'descripcion', 'color', 'marca_id', 'capellada', 'forro', 'suela',
      'imagen_original', 'imagen_sketch', 'imagen_id',
      'talla_21', 'talla_22', 'talla_23', 'talla_24', 'talla_25', 'talla_26', 'talla_27',
      'talla_28', 'talla_29', 'talla_30', 'talla_31', 'talla_32', 'talla_33', 'talla_34',
      'talla_35', 'talla_36', 'talla_37', 'talla_38', 'talla_39', 'talla_40', 'talla_41',
      'talla_42', 'talla_43'
    ];
    
    // Filter data to only include valid columns
    const filteredData = {};
    for (const key of validColumns) {
      if (data[key] !== undefined && data[key] !== null && data[key] !== '') {
        filteredData[key] = data[key];
      }
    }
    
    // Use nombre as codigo if codigo not provided
    if (!filteredData.codigo && data.nombre) {
      filteredData.codigo = data.nombre;
    }
    if (!filteredData.codigo) {
      filteredData.codigo = 'PROD-' + Date.now();
    }
    
    // orden_id can be null for catalog products
    if (data.orden_id) {
      filteredData.orden_id = data.orden_id;
    }
    
    const columns = Object.keys(filteredData).join(', ');
    const placeholders = Object.keys(filteredData).map(k => '@' + k).join(', ');
    const stmt = this.db.prepare(`INSERT INTO productos (${columns}) VALUES (${placeholders})`);
    const result = stmt.run(filteredData);
    return { id: result.lastInsertRowid, ...filteredData };
  }

  updateProducto(id, data) {
    // Define valid columns for productos table
    const validColumns = [
      'orden_id', 'codigo', 'nombre', 'descripcion', 'color', 'marca_id', 'capellada', 'forro', 'suela',
      'imagen_original', 'imagen_sketch', 'imagen_id',
      'talla_21', 'talla_22', 'talla_23', 'talla_24', 'talla_25', 'talla_26', 'talla_27',
      'talla_28', 'talla_29', 'talla_30', 'talla_31', 'talla_32', 'talla_33', 'talla_34',
      'talla_35', 'talla_36', 'talla_37', 'talla_38', 'talla_39', 'talla_40', 'talla_41',
      'talla_42', 'talla_43'
    ];
    
    // Filter data to only include valid columns
    const filteredData = {};
    for (const key of validColumns) {
      if (data[key] !== undefined) {
        filteredData[key] = data[key];
      }
    }
    
    // Use nombre as codigo if codigo not provided
    if (!filteredData.codigo && data.nombre) {
      filteredData.codigo = data.nombre;
    }
    
    if (Object.keys(filteredData).length === 0) {
      return { id, ...data };
    }
    
    const sets = Object.keys(filteredData).map(k => `${k} = @${k}`).join(', ');
    const stmt = this.db.prepare(`UPDATE productos SET ${sets}, updated_at = CURRENT_TIMESTAMP WHERE id = @id`);
    stmt.run({ ...filteredData, id });
    return { id, ...filteredData };
  }

  deleteProducto(id) {
    this.db.prepare('DELETE FROM productos WHERE id = ?').run(id);
    return true;
  }

  bulkCreateProductos(productos) {
    const insertProducto = this.db.prepare(`
      INSERT INTO productos (
        orden_id, codigo, color, marca_id, capellada, forro, suela,
        talla_21, talla_22, talla_23, talla_24, talla_25, talla_26, talla_27,
        talla_28, talla_29, talla_30, talla_31, talla_32, talla_33, talla_34,
        talla_35, talla_36, talla_37, talla_38, talla_39, talla_40, talla_41,
        talla_42, talla_43
      ) VALUES (
        @orden_id, @codigo, @color, @marca_id, @capellada, @forro, @suela,
        @talla_21, @talla_22, @talla_23, @talla_24, @talla_25, @talla_26, @talla_27,
        @talla_28, @talla_29, @talla_30, @talla_31, @talla_32, @talla_33, @talla_34,
        @talla_35, @talla_36, @talla_37, @talla_38, @talla_39, @talla_40, @talla_41,
        @talla_42, @talla_43
      )
    `);

    const insertMany = this.db.transaction((items) => {
      const results = [];
      for (const item of items) {
        // Asegurar valores por defecto
        const producto = {
          orden_id: item.orden_id,
          codigo: item.codigo || '',
          color: item.color || '',
          marca_id: item.marca_id || null,
          capellada: item.capellada || '',
          forro: item.forro || '',
          suela: item.suela || '',
          ...Object.fromEntries(
            Array.from({ length: 23 }, (_, i) => [`talla_${i + 21}`, item[`talla_${i + 21}`] || item[String(i + 21)] || 0])
          )
        };
        const result = insertProducto.run(producto);
        results.push({ id: result.lastInsertRowid, ...producto });
      }
      return results;
    });

    return insertMany(productos);
  }

  // ==================== MARCAS ====================
  getMarcas() {
    return this.db.prepare('SELECT * FROM marcas WHERE activo = 1 ORDER BY nombre').all();
  }

  createMarca(data) {
    const stmt = this.db.prepare(`
      INSERT INTO marcas (nombre, logo_path, color_header)
      VALUES (@nombre, @logo_path, @color_header)
    `);
    const result = stmt.run(data);
    return { id: result.lastInsertRowid, ...data };
  }

  updateMarca(id, data) {
    const stmt = this.db.prepare(`
      UPDATE marcas SET nombre = @nombre, logo_path = @logo_path, color_header = @color_header
      WHERE id = @id
    `);
    stmt.run({ ...data, id });
    return { id, ...data };
  }

  deleteMarca(id) {
    this.db.prepare('UPDATE marcas SET activo = 0 WHERE id = ?').run(id);
    return true;
  }

  // ==================== COLORES ====================
  getColores() {
    return this.db.prepare('SELECT * FROM colores ORDER BY nombre').all();
  }

  createColor(data) {
    const stmt = this.db.prepare('INSERT INTO colores (nombre, hex_code) VALUES (@nombre, @hex_code)');
    const result = stmt.run(data);
    return { id: result.lastInsertRowid, ...data };
  }

  updateColor(id, data) {
    const stmt = this.db.prepare('UPDATE colores SET nombre = @nombre, hex_code = @hex_code WHERE id = @id');
    stmt.run({ ...data, id });
    return { id, ...data };
  }

  deleteColor(id) {
    this.db.prepare('DELETE FROM colores WHERE id = ?').run(id);
    return true;
  }

  // ==================== PLANTILLAS ====================
  getPlantillas() {
    return this.db.prepare('SELECT * FROM plantillas WHERE activo = 1 ORDER BY tipo, nombre').all();
  }

  getPlantillaById(id) {
    return this.db.prepare('SELECT * FROM plantillas WHERE id = ?').get(id);
  }

  createPlantilla(data) {
    const stmt = this.db.prepare(`
      INSERT INTO plantillas (nombre, tipo, descripcion, config_json, ancho_mm, alto_mm)
      VALUES (@nombre, @tipo, @descripcion, @config_json, @ancho_mm, @alto_mm)
    `);
    const result = stmt.run(data);
    return { id: result.lastInsertRowid, ...data };
  }

  updatePlantilla(id, data) {
    const stmt = this.db.prepare(`
      UPDATE plantillas SET 
        nombre = @nombre, tipo = @tipo, descripcion = @descripcion,
        config_json = @config_json, ancho_mm = @ancho_mm, alto_mm = @alto_mm,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = @id
    `);
    stmt.run({ ...data, id });
    return { id, ...data };
  }

  deletePlantilla(id) {
    this.db.prepare('UPDATE plantillas SET activo = 0 WHERE id = ?').run(id);
    return true;
  }

  // ==================== IMÁGENES ====================
  saveImageRecord(data) {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO imagenes (codigo_modelo, path_original, path_sketch, formato, hash_checksum, width, height)
      VALUES (@codigo_modelo, @path_original, @path_sketch, @formato, @hash_checksum, @width, @height)
    `);
    const result = stmt.run(data);
    return { id: result.lastInsertRowid, ...data };
  }

  getImageByCode(codigo) {
    return this.db.prepare('SELECT * FROM imagenes WHERE codigo_modelo = ?').get(codigo);
  }

  // ==================== CONFIGURACIÓN ====================
  getConfig(key) {
    const row = this.db.prepare('SELECT value FROM configuracion WHERE key = ?').get(key);
    return row ? row.value : null;
  }

  setConfig(key, value) {
    this.db.prepare(`
      INSERT OR REPLACE INTO configuracion (key, value, updated_at)
      VALUES (?, ?, CURRENT_TIMESTAMP)
    `).run(key, value);
    return true;
  }

  getConfiguracion() {
    const rows = this.db.prepare('SELECT key, value FROM configuracion').all();
    const config = {};
    for (const row of rows) {
      try {
        config[row.key] = JSON.parse(row.value);
      } catch {
        config[row.key] = row.value;
      }
    }
    return config;
  }

  updateConfiguracion(data) {
    const updateConfig = this.db.transaction((configData) => {
      for (const [key, value] of Object.entries(configData)) {
        const valueStr = typeof value === 'object' ? JSON.stringify(value) : String(value);
        this.db.prepare(`
          INSERT OR REPLACE INTO configuracion (key, value, updated_at)
          VALUES (?, ?, CURRENT_TIMESTAMP)
        `).run(key, valueStr);
      }
    });
    updateConfig(data);
    return this.getConfiguracion();
  }

  // ==================== IMÁGENES (CRUD completo) ====================
  getImagenes() {
    // Verificar si la tabla nueva existe, si no crearla
    this.ensureImagenesTable();
    const imagenes = this.db.prepare(`
      SELECT i.*, m.nombre as marca_nombre 
      FROM imagenes_new i
      LEFT JOIN marcas m ON i.marca_id = m.id
      ORDER BY i.created_at DESC
    `).all();
    
    // Para imágenes que tienen ruta pero no base64, cargar el base64 desde el archivo
    const fs = require('fs');
    const path = require('path');
    
    return imagenes.map(img => {
      if (img.ruta && !img.data_base64) {
        try {
          if (fs.existsSync(img.ruta)) {
            const buffer = fs.readFileSync(img.ruta);
            const ext = path.extname(img.ruta).toLowerCase();
            const mimeTypes = {
              '.png': 'image/png',
              '.jpg': 'image/jpeg',
              '.jpeg': 'image/jpeg',
              '.gif': 'image/gif',
              '.webp': 'image/webp',
              '.bmp': 'image/bmp'
            };
            const mimeType = mimeTypes[ext] || 'image/png';
            img.data_base64 = `data:${mimeType};base64,${buffer.toString('base64')}`;
          }
        } catch (error) {
          console.error('Error loading image from file:', error);
        }
      }
      return img;
    });
  }

  ensureImagenesTable() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS imagenes_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        tipo TEXT DEFAULT 'original',
        ruta TEXT,
        data_base64 TEXT,
        marca_id INTEGER,
        producto_id INTEGER,
        hash TEXT,
        width INTEGER,
        height INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (marca_id) REFERENCES marcas(id) ON DELETE SET NULL
      )
    `);
  }

  getImagenById(id) {
    this.ensureImagenesTable();
    const img = this.db.prepare('SELECT * FROM imagenes_new WHERE id = ?').get(id);
    
    // Si tiene ruta pero no base64, cargar desde archivo
    if (img && img.ruta && !img.data_base64) {
      const fs = require('fs');
      const path = require('path');
      try {
        if (fs.existsSync(img.ruta)) {
          const buffer = fs.readFileSync(img.ruta);
          const ext = path.extname(img.ruta).toLowerCase();
          const mimeTypes = {
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.gif': 'image/gif',
            '.webp': 'image/webp',
            '.bmp': 'image/bmp'
          };
          const mimeType = mimeTypes[ext] || 'image/png';
          img.data_base64 = `data:${mimeType};base64,${buffer.toString('base64')}`;
        }
      } catch (error) {
        console.error('Error loading image from file:', error);
      }
    }
    
    return img;
  }

  createImagen(data) {
    this.ensureImagenesTable();
    
    // Debug: Log raw incoming data
    console.log('=== createImagen called ===');
    console.log('Raw data keys:', Object.keys(data || {}));
    for (const [key, value] of Object.entries(data || {})) {
      const type = typeof value;
      const preview = type === 'string' ? (value.length > 50 ? value.substring(0, 50) + '...' : value) : value;
      console.log(`  ${key}: [${type}] ${preview}`);
    }

    const stmt = this.db.prepare(`
      INSERT INTO imagenes_new (nombre, tipo, ruta, data_base64, marca_id, producto_id, hash, width, height)
      VALUES (@nombre, @tipo, @ruta, @data_base64, @marca_id, @producto_id, @hash, @width, @height)
    `);
    
    // Si viene buffer (array de bytes), convertir a base64
    let dataBase64 = null;
    if (data.buffer && Array.isArray(data.buffer)) {
      const base64Str = Buffer.from(data.buffer).toString('base64');
      dataBase64 = `data:image/png;base64,${base64Str}`;
    } else if (typeof data.data_base64 === 'string') {
      dataBase64 = data.data_base64;
    }
    
    // Función helper para convertir valores vacíos a null (SQLite no acepta '' para INTEGER)
    const toNullableInt = (val) => {
      if (val === '' || val === undefined || val === null || typeof val === 'object') return null;
      const num = parseInt(val, 10);
      return isNaN(num) ? null : num;
    };
    
    // Función helper para strings - asegura que sea string primitivo o null
    const toSafeString = (val, defaultVal = null) => {
      if (val === '' || val === undefined || val === null) return defaultVal;
      if (typeof val === 'object') return defaultVal;
      return String(val);
    };
    
    const insertData = {
      nombre: toSafeString(data.nombre) || toSafeString(data.codigo) || 'imagen',
      tipo: toSafeString(data.tipo) || 'original',
      ruta: toSafeString(data.ruta),
      data_base64: dataBase64,
      marca_id: toNullableInt(data.marca_id),
      producto_id: toNullableInt(data.producto_id),
      hash: toSafeString(data.hash),
      width: toNullableInt(data.width),
      height: toNullableInt(data.height),
    };
    
    // Validate all values are correct types for SQLite
    // SQLite only accepts: numbers, strings, bigints, buffers, and null
    for (const [key, value] of Object.entries(insertData)) {
      if (value === null || value === undefined) {
        insertData[key] = null;
        continue;
      }
      
      const type = typeof value;
      if (type === 'boolean') {
        // Convert boolean to integer
        insertData[key] = value ? 1 : 0;
      } else if (type === 'object') {
        // Objects are not allowed - convert to null or string
        console.warn(`Converting object to null for ${key}`);
        insertData[key] = null;
      } else if (type !== 'string' && type !== 'number' && type !== 'bigint' && !Buffer.isBuffer(value)) {
        console.error(`Invalid type for ${key}: ${type}`, value);
        insertData[key] = null;
      }
    }
    
    console.log('Creating imagen - fields:', Object.keys(insertData).join(', '));
    console.log('Creating imagen - nombre:', insertData.nombre, 'tipo:', insertData.tipo);
    console.log('Creating imagen - has data_base64:', !!insertData.data_base64, 'length:', insertData.data_base64?.length || 0);
    console.log('Creating imagen - all types:', Object.entries(insertData).map(([k, v]) => `${k}:${typeof v}`).join(', '));
    
    try {
      const result = stmt.run(insertData);
      return { id: result.lastInsertRowid, ...insertData };
    } catch (error) {
      console.error('Error inserting imagen:', error);
      console.error('Data types:', Object.entries(insertData).map(([k, v]) => `${k}: ${typeof v}`).join(', '));
      throw error;
    }
  }

  updateImagen(id, data) {
    const sets = [];
    const values = { id };
    
    if (data.nombre !== undefined) { sets.push('nombre = @nombre'); values.nombre = data.nombre; }
    if (data.tipo !== undefined) { sets.push('tipo = @tipo'); values.tipo = data.tipo; }
    if (data.ruta !== undefined) { sets.push('ruta = @ruta'); values.ruta = data.ruta; }
    if (data.marca_id !== undefined) { sets.push('marca_id = @marca_id'); values.marca_id = data.marca_id; }
    
    if (sets.length > 0) {
      const stmt = this.db.prepare(`UPDATE imagenes_new SET ${sets.join(', ')} WHERE id = @id`);
      stmt.run(values);
    }
    
    return this.getImagenById(id);
  }

  deleteImagen(id) {
    this.db.prepare('DELETE FROM imagenes_new WHERE id = ?').run(id);
    return true;
  }

  // ==================== PRODUCTOS: getAllProductos ====================
  getAllProductos() {
    const productos = this.db.prepare(`
      SELECT p.*, m.nombre as marca_nombre, o.numero_orden,
             i.ruta as imagen_ruta, i.data_base64 as imagen_data_base64, i.tipo as imagen_tipo
      FROM productos p
      LEFT JOIN marcas m ON p.marca_id = m.id
      LEFT JOIN ordenes o ON p.orden_id = o.id
      LEFT JOIN imagenes_new i ON p.imagen_id = i.id
      ORDER BY p.created_at DESC
    `).all();
    
    // Load base64 for images that have ruta but no data_base64
    return productos.map(p => {
      if (p.imagen_ruta && !p.imagen_data_base64) {
        try {
          const fs = require('fs');
          const path = require('path');
          if (fs.existsSync(p.imagen_ruta)) {
            const data = fs.readFileSync(p.imagen_ruta);
            const base64 = data.toString('base64');
            const ext = path.extname(p.imagen_ruta).slice(1).toLowerCase();
            const mime = ext === 'png' ? 'image/png' : ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : 'image/png';
            p.imagen_data_base64 = `data:${mime};base64,${base64}`;
          }
        } catch (e) {
          console.error('Error loading image for product:', e.message);
        }
      }
      return p;
    });
  }

  // ==================== HISTORIAL DE ACTIVIDAD ====================
  getHistorial(entidad = null, entidadId = null, limit = 50) {
    let query = 'SELECT * FROM historial_actividad';
    const params = [];
    const conditions = [];

    if (entidad) {
      conditions.push('entidad = ?');
      params.push(entidad);
    }
    if (entidadId) {
      conditions.push('entidad_id = ?');
      params.push(entidadId);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY created_at DESC LIMIT ?';
    params.push(limit);

    return this.db.prepare(query).all(...params);
  }

  getHistorialByOrden(ordenId, limit = 20) {
    return this.db.prepare(`
      SELECT * FROM historial_actividad 
      WHERE (entidad = 'orden' AND entidad_id = ?) 
         OR (entidad = 'producto' AND entidad_id IN (SELECT id FROM productos WHERE orden_id = ?))
      ORDER BY created_at DESC 
      LIMIT ?
    `).all(ordenId, ordenId, limit);
  }

  registrarActividad(data) {
    const stmt = this.db.prepare(`
      INSERT INTO historial_actividad (entidad, entidad_id, accion, descripcion, datos_anteriores, datos_nuevos, usuario)
      VALUES (@entidad, @entidad_id, @accion, @descripcion, @datos_anteriores, @datos_nuevos, @usuario)
    `);
    
    const result = stmt.run({
      entidad: data.entidad,
      entidad_id: data.entidad_id || null,
      accion: data.accion,
      descripcion: data.descripcion,
      datos_anteriores: data.datos_anteriores ? JSON.stringify(data.datos_anteriores) : null,
      datos_nuevos: data.datos_nuevos ? JSON.stringify(data.datos_nuevos) : null,
      usuario: data.usuario || 'sistema'
    });

    return { id: result.lastInsertRowid, ...data };
  }

  // Métodos helper para registrar actividad automáticamente
  logOrdenCreada(orden) {
    return this.registrarActividad({
      entidad: 'orden',
      entidad_id: orden.id,
      accion: 'crear',
      descripcion: `Orden ${orden.numero_orden} creada`,
      datos_nuevos: orden
    });
  }

  logOrdenActualizada(ordenId, datosAnteriores, datosNuevos) {
    return this.registrarActividad({
      entidad: 'orden',
      entidad_id: ordenId,
      accion: 'actualizar',
      descripcion: `Orden actualizada`,
      datos_anteriores: datosAnteriores,
      datos_nuevos: datosNuevos
    });
  }

  logEstadoCambiado(orden, estadoAnterior, estadoNuevo) {
    return this.registrarActividad({
      entidad: 'orden',
      entidad_id: orden.id,
      accion: 'estado',
      descripcion: `Estado cambiado de "${estadoAnterior}" a "${estadoNuevo}"`,
      datos_anteriores: { estado: estadoAnterior },
      datos_nuevos: { estado: estadoNuevo }
    });
  }

  logProductoAgregado(producto) {
    return this.registrarActividad({
      entidad: 'producto',
      entidad_id: producto.id,
      accion: 'crear',
      descripcion: `Producto ${producto.codigo} agregado a orden`,
      datos_nuevos: producto
    });
  }

  logExportacion(tipo, cantidad) {
    return this.registrarActividad({
      entidad: 'sistema',
      accion: 'exportar',
      descripcion: `Exportación ${tipo}: ${cantidad} registros`
    });
  }

  logImpresion(tipo, cantidad) {
    return this.registrarActividad({
      entidad: 'sistema',
      accion: 'imprimir',
      descripcion: `Impresión ${tipo}: ${cantidad} etiquetas`
    });
  }

  // ==================== CERRAR CONEXIÓN ====================
  close() {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}

module.exports = new DatabaseService();
