import React, { useState, useEffect } from 'react'
import { Edit, Trash2, Image as ImageIcon, Tag } from 'lucide-react'
import { HoverPreview, ProductoPreviewCard, ImageZoom } from './HoverPreview'
import EtiquetaThumbnail, { EtiquetaPreviewCard } from './EtiquetaThumbnail'

const TALLAS_DISPLAY = [21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43]

// Helper function to get image source from either ruta or data_base64
const getImageSrc = (img) => {
  if (!img) return null;
  if (img.data_base64) {
    if (img.data_base64.startsWith('data:')) {
      return img.data_base64;
    }
    return `data:image/png;base64,${img.data_base64}`;
  }
  if (img.ruta) {
    return `file://${img.ruta}`;
  }
  return null;
};

function TablaProductos({ productos, onEdit, onDelete, showEtiquetaPreview = true }) {
  const [imagenes, setImagenes] = useState({})

  // Cargar imágenes de productos
  useEffect(() => {
    const loadImagenes = async () => {
      if (!productos || productos.length === 0) return
      
      try {
        const allImagenes = await window.electronAPI?.getImagenes?.() || []
        const imagenesMap = {}
        
        productos.forEach(p => {
          const imagen = allImagenes.find(img => img.producto_id === p.id && img.tipo === 'producto')
          if (imagen) {
            imagenesMap[p.id] = getImageSrc(imagen)
          }
        })
        
        setImagenes(imagenesMap)
      } catch (error) {
        console.error('Error loading images:', error)
      }
    }
    
    loadImagenes()
  }, [productos])

  if (!productos || productos.length === 0) {
    return (
      <div className="empty-state py-8">
        <ImageIcon className="empty-state-icon" />
        <p className="empty-state-title">Sin productos</p>
        <p className="empty-state-description">
          Agrega productos a esta orden
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="table min-w-[1200px]">
        <thead>
          <tr>
            <th className="sticky left-0 bg-secondary-50 dark:bg-slate-800 z-10">Código</th>
            <th>Img</th>
            {showEtiquetaPreview && <th>Etiqueta</th>}
            <th>Color</th>
            <th>Marca</th>
            <th>Capellada</th>
            <th>Forro</th>
            <th>Suela</th>
            {TALLAS_DISPLAY.map(t => (
              <th key={t} className="text-center w-10">{t}</th>
            ))}
            <th className="text-center">Total</th>
            <th className="text-right sticky right-0 bg-secondary-50 dark:bg-slate-800">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {productos.map(producto => (
            <tr key={producto.id}>
              <td className="font-medium sticky left-0 bg-white dark:bg-slate-900 z-10">
                <HoverPreview
                  preview={
                    <ProductoPreviewCard 
                      producto={producto}
                      imagenUrl={imagenes[producto.id]}
                    />
                  }
                  width={280}
                >
                  <span className="hover:text-primary-600 transition-colors cursor-help">
                    {producto.codigo}
                  </span>
                </HoverPreview>
              </td>
              <td>
                {imagenes[producto.id] ? (
                  <ImageZoom
                    src={imagenes[producto.id]}
                    alt={producto.codigo}
                    className="w-8 h-8 rounded object-cover"
                  />
                ) : (
                  <div className="w-8 h-8 rounded bg-secondary-100 dark:bg-slate-700 flex items-center justify-center">
                    <ImageIcon className="w-4 h-4 text-secondary-400" />
                  </div>
                )}
              </td>
              {showEtiquetaPreview && (
                <td>
                  <HoverPreview
                    preview={<EtiquetaPreviewCard producto={producto} />}
                    width={240}
                  >
                    <EtiquetaThumbnail 
                      producto={producto} 
                      size="sm"
                      showHover={true}
                    />
                  </HoverPreview>
                </td>
              )}
              <td>
                <div className="flex items-center gap-2">
                  <span>{producto.color || '-'}</span>
                </div>
              </td>
              <td>{producto.marca_nombre || '-'}</td>
              <td>{producto.capellada || '-'}</td>
              <td>{producto.forro || '-'}</td>
              <td>{producto.suela || '-'}</td>
              {TALLAS_DISPLAY.map(t => {
                const cant = producto[`talla_${t}`] || 0
                return (
                  <td key={t} className={`text-center ${cant > 0 ? 'font-medium text-primary-600 dark:text-primary-400' : 'text-secondary-300 dark:text-slate-600'}`}>
                    {cant > 0 ? cant : '-'}
                  </td>
                )
              })}
              <td className="text-center font-bold text-primary-700 dark:text-primary-400">
                {producto.total_pares || 0}
              </td>
              <td className="text-right sticky right-0 bg-white dark:bg-slate-900">
                <div className="flex items-center justify-end gap-1">
                  <button 
                    onClick={() => onEdit(producto)}
                    className="btn btn-ghost btn-icon"
                    title="Editar"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => onDelete(producto.id)}
                    className="btn btn-ghost btn-icon text-danger-500 hover:bg-danger-50 dark:hover:bg-danger-900/20"
                    title="Eliminar"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default TablaProductos
