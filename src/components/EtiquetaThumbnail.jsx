import React, { useState, useEffect, useMemo } from 'react'
import { Eye, Tag, AlertCircle } from 'lucide-react'

/**
 * Componente para mostrar un thumbnail de cómo se vería la etiqueta
 */
const EtiquetaThumbnail = ({ 
  producto, 
  plantilla = null,
  size = 'sm', // sm, md, lg
  showHover = true,
  onClick = null 
}) => {
  const [isHovered, setIsHovered] = useState(false)
  
  // Tamaños del thumbnail
  const sizes = {
    sm: { width: 80, height: 48, fontSize: 6 },
    md: { width: 120, height: 72, fontSize: 8 },
    lg: { width: 160, height: 96, fontSize: 10 }
  }
  
  const { width, height, fontSize } = sizes[size] || sizes.sm

  // Datos de ejemplo para el preview
  const previewData = useMemo(() => ({
    codigo: producto?.codigo || 'CODIGO',
    color: producto?.color || 'COLOR',
    marca: producto?.marca_nombre || 'MARCA',
    talla: '38',
    total: producto?.total_pares || 0
  }), [producto])

  // Renderizar mini etiqueta
  const renderMiniEtiqueta = () => {
    const headerColor = plantilla?.color_header || '#1a1a2e'
    
    return (
      <svg 
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-full"
        style={{ backgroundColor: '#fff' }}
      >
        {/* Header con marca */}
        <rect 
          x="0" 
          y="0" 
          width={width} 
          height={height * 0.25} 
          fill={headerColor}
        />
        <text 
          x={width / 2} 
          y={height * 0.17} 
          fill="white" 
          fontSize={fontSize * 0.9}
          fontWeight="bold"
          textAnchor="middle"
        >
          {previewData.marca.substring(0, 12)}
        </text>

        {/* Código */}
        <text 
          x={width / 2} 
          y={height * 0.42} 
          fill="#1f2937" 
          fontSize={fontSize * 1.2}
          fontWeight="bold"
          textAnchor="middle"
        >
          {previewData.codigo.substring(0, 15)}
        </text>

        {/* Color */}
        <text 
          x={width / 2} 
          y={height * 0.58} 
          fill="#6b7280" 
          fontSize={fontSize * 0.8}
          textAnchor="middle"
        >
          {previewData.color.substring(0, 12)}
        </text>

        {/* Talla destacada */}
        <rect 
          x={width * 0.35} 
          y={height * 0.65} 
          width={width * 0.3} 
          height={height * 0.28} 
          fill="#f3f4f6"
          rx="2"
        />
        <text 
          x={width / 2} 
          y={height * 0.85} 
          fill="#1f2937" 
          fontSize={fontSize * 1.5}
          fontWeight="bold"
          textAnchor="middle"
        >
          {previewData.talla}
        </text>

        {/* Borde */}
        <rect 
          x="0.5" 
          y="0.5" 
          width={width - 1} 
          height={height - 1} 
          fill="none"
          stroke="#e5e7eb"
          strokeWidth="1"
        />
      </svg>
    )
  }

  if (!producto) {
    return (
      <div 
        className="flex items-center justify-center bg-secondary-100 dark:bg-slate-700 rounded"
        style={{ width, height }}
      >
        <AlertCircle className="w-4 h-4 text-secondary-400" />
      </div>
    )
  }

  return (
    <div
      className={`
        relative overflow-hidden rounded border border-secondary-200 dark:border-slate-600
        ${showHover ? 'cursor-pointer hover:shadow-md transition-shadow' : ''}
        ${onClick ? 'cursor-pointer' : ''}
      `}
      style={{ width, height }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClick}
    >
      {renderMiniEtiqueta()}
      
      {/* Overlay hover */}
      {showHover && isHovered && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
          <Eye className="w-4 h-4 text-white" />
        </div>
      )}
    </div>
  )
}

/**
 * Grid de thumbnails para múltiples tallas de un producto
 */
export const EtiquetaThumbnailGrid = ({ producto, plantilla, maxTallas = 4 }) => {
  const tallasConCantidad = useMemo(() => {
    const tallas = []
    for (let t = 21; t <= 43; t++) {
      const cantidad = producto?.[`talla_${t}`] || 0
      if (cantidad > 0) {
        tallas.push({ talla: t, cantidad })
      }
    }
    return tallas.slice(0, maxTallas)
  }, [producto, maxTallas])

  if (tallasConCantidad.length === 0) {
    return (
      <div className="text-xs text-secondary-400 dark:text-slate-500">
        Sin tallas definidas
      </div>
    )
  }

  return (
    <div className="flex gap-1 flex-wrap">
      {tallasConCantidad.map(({ talla, cantidad }) => (
        <div key={talla} className="text-center">
          <EtiquetaThumbnail 
            producto={{ ...producto, talla_actual: talla }}
            plantilla={plantilla}
            size="sm"
            showHover={false}
          />
          <span className="text-xs text-secondary-500 dark:text-slate-400">
            {talla} ({cantidad})
          </span>
        </div>
      ))}
      {producto && tallasConCantidad.length < Object.keys(producto).filter(k => k.startsWith('talla_') && producto[k] > 0).length && (
        <div className="flex items-center justify-center w-16 h-12 bg-secondary-100 dark:bg-slate-700 rounded text-xs text-secondary-500">
          +más
        </div>
      )}
    </div>
  )
}

/**
 * Preview card de etiqueta más grande para hover
 */
export const EtiquetaPreviewCard = ({ producto, plantilla, talla = null }) => {
  const selectedTalla = talla || (() => {
    for (let t = 21; t <= 43; t++) {
      if (producto?.[`talla_${t}`] > 0) return t
    }
    return 38
  })()

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center gap-2 text-sm text-secondary-600 dark:text-slate-400">
        <Tag className="w-4 h-4" />
        Vista previa de etiqueta
      </div>
      
      <div className="flex justify-center">
        <EtiquetaThumbnail 
          producto={{ ...producto, talla_actual: selectedTalla }}
          plantilla={plantilla}
          size="lg"
          showHover={false}
        />
      </div>

      <div className="text-xs text-center text-secondary-500 dark:text-slate-400">
        <p>Código: <span className="font-medium">{producto?.codigo}</span></p>
        <p>Talla mostrada: <span className="font-medium">{selectedTalla}</span></p>
        <p>Total pares: <span className="font-medium">{producto?.total_pares || 0}</span></p>
      </div>

      {/* Selector de tallas para preview */}
      <div className="flex flex-wrap gap-1 justify-center pt-2 border-t border-secondary-100 dark:border-slate-700">
        {Array.from({ length: 23 }, (_, i) => i + 21).map(t => {
          const cantidad = producto?.[`talla_${t}`] || 0
          if (cantidad === 0) return null
          return (
            <span 
              key={t}
              className={`
                px-1.5 py-0.5 text-xs rounded
                ${t === selectedTalla 
                  ? 'bg-primary-500 text-white' 
                  : 'bg-secondary-100 dark:bg-slate-700 text-secondary-600 dark:text-slate-400'
                }
              `}
            >
              {t}
            </span>
          )
        })}
      </div>
    </div>
  )
}

export default EtiquetaThumbnail
