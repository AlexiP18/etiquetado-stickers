# StickerApp Pro 📦

Sistema profesional de generación de etiquetas para calzado. Aplicación híbrida construida con Electron + React + SQLite.

## 🚀 Características

- **Gestión de Órdenes**: Crea, edita y da seguimiento a órdenes de producción
- **Catálogo de Productos**: Gestión de productos con tallas del 21 al 43
- **Editor de Etiquetas**: Editor visual con canvas para diseñar etiquetas personalizadas
- **Conversión a Boceto**: Transforma imágenes de calzado en dibujos de líneas
- **Importación/Exportación Excel**: Compatible con archivos Excel existentes
- **Generación de PDF**: Genera etiquetas listas para imprimir
- **Base de Datos Local**: SQLite para almacenamiento persistente

## 📋 Requisitos

- Node.js 18 o superior
- npm 9 o superior
- Windows 10/11 (para la versión desktop)

## ⚡ Instalación

1. **Clonar el repositorio**
   ```bash
   git clone <repo-url>
   cd Etiquetado
   ```

2. **Instalar dependencias**
   ```bash
   npm install
   ```

3. **Ejecutar en modo desarrollo**
   ```bash
   npm run electron:dev
   ```

4. **Compilar para producción**
   ```bash
   npm run electron:build
   ```

## 🛠️ Estructura del Proyecto

```
Etiquetado/
├── electron/           # Proceso principal de Electron
│   ├── main.js        # Entrada de Electron, IPC handlers
│   └── preload.js     # Bridge seguro a renderer
├── server/            # Servicios del backend
│   └── services/      
│       ├── DatabaseService.js   # SQLite CRUD
│       ├── ImageService.js      # Gestión de imágenes
│       ├── SketchService.js     # Conversión a boceto
│       ├── ExcelService.js      # Import/Export Excel
│       └── PDFService.js        # Generación de PDFs
├── src/               # Frontend React
│   ├── components/    # Componentes reutilizables
│   ├── pages/         # Páginas/vistas
│   └── stores/        # Zustand stores
├── public/            # Assets estáticos
└── data/              # Base de datos local (generada)
```

## 📱 Páginas

- **Dashboard**: Vista general con estadísticas
- **Órdenes**: Listado y gestión de órdenes
- **Detalle de Orden**: Productos y generación de etiquetas
- **Clientes**: CRUD de clientes
- **Marcas**: Gestión de marcas con colores
- **Colores**: Paleta de colores disponibles
- **Imágenes**: Galería con conversión a boceto
- **Plantillas**: Diseños de etiquetas predefinidos
- **Editor de Etiquetas**: Canvas visual para personalización
- **Configuración**: Ajustes de la aplicación

## 🎨 Tecnologías

- **Frontend**: React 18, Tailwind CSS, Zustand, React Router
- **Desktop**: Electron 28
- **Base de Datos**: better-sqlite3
- **Canvas**: Fabric.js
- **PDF**: jsPDF
- **Excel**: SheetJS (xlsx)
- **Build**: Vite, electron-builder

## 📄 Scripts Disponibles

```bash
npm run dev           # Servidor Vite de desarrollo
npm run electron:dev  # Electron + Vite en desarrollo
npm run build         # Build de producción (Vite)
npm run electron:build # Build de producción (Electron)
```

## 🗃️ Base de Datos

La base de datos SQLite se crea automáticamente en:
- **Desarrollo**: `./data/stickerapp.db`
- **Producción**: `%APPDATA%/sticker-app-pro/data/`

### Tablas

- `clientes` - Información de clientes
- `ordenes` - Órdenes de producción
- `productos` - Productos con tallas
- `marcas` - Catálogo de marcas
- `colores` - Paleta de colores
- `imagenes_new` - Imágenes almacenadas
- `plantillas` - Plantillas de etiquetas
- `configuracion` - Configuración de la app

## 📝 Licencia

MIT © 2024 Alex Poaquiza
