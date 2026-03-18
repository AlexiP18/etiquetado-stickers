import React, { useState, useRef, useEffect } from 'react'
import { Eye, X } from 'lucide-react'

/**
 * Componente de previsualización al hacer hover sobre una fila
 */
export const HoverPreview = ({ 
  children, 
  preview, 
  position = 'right', 
  delay = 300,
  width = 300 
}) => {
  const [show, setShow] = useState(false)
  const [coords, setCoords] = useState({ x: 0, y: 0 })
  const triggerRef = useRef(null)
  const timeoutRef = useRef(null)

  const handleMouseEnter = (e) => {
    const rect = triggerRef.current?.getBoundingClientRect()
    if (rect) {
      let x = rect.right + 10
      let y = rect.top

      // Ajustar si se sale de la pantalla
      if (x + width > window.innerWidth) {
        x = rect.left - width - 10
      }
      if (y + 200 > window.innerHeight) {
        y = window.innerHeight - 210
      }

      setCoords({ x, y })
    }

    timeoutRef.current = setTimeout(() => {
      setShow(true)
    }, delay)
  }

  const handleMouseLeave = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    setShow(false)
  }

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  return (
    <>
      <div
        ref={triggerRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="inline-block"
      >
        {children}
      </div>
      {show && preview && (
        <div
          className="fixed z-50 bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-secondary-200 dark:border-slate-700 overflow-hidden animate-fade-in"
          style={{
            left: coords.x,
            top: coords.y,
            width: width
          }}
          onMouseEnter={() => setShow(true)}
          onMouseLeave={handleMouseLeave}
        >
          {preview}
        </div>
      )}
    </>
  )
}

/**
 * Preview card para producto con imagen
 */
export const ProductoPreviewCard = ({ producto, imagenUrl }) => {
  return (
    <div className="p-4">
      {/* Imagen */}
      {imagenUrl ? (
        <div className="w-full h-40 bg-secondary-100 dark:bg-slate-700 rounded-lg overflow-hidden mb-3">
          <img 
            src={imagenUrl} 
            alt={producto.codigo}
            className="w-full h-full object-contain"
            onError={(e) => {
              e.target.style.display = 'none'
            }}
          />
        </div>
      ) : (
        <div className="w-full h-40 bg-secondary-100 dark:bg-slate-700 rounded-lg flex items-center justify-center mb-3">
          <span className="text-secondary-400 dark:text-slate-500 text-sm">Sin imagen</span>
        </div>
      )}

      {/* Info */}
      <div className="space-y-2">
        <h4 className="font-bold text-secondary-900 dark:text-white">
          {producto.codigo}
        </h4>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <span className="text-secondary-500 dark:text-slate-400">Color:</span>
            <span className="ml-1 text-secondary-900 dark:text-white">{producto.color || '-'}</span>
          </div>
          <div>
            <span className="text-secondary-500 dark:text-slate-400">Marca:</span>
            <span className="ml-1 text-secondary-900 dark:text-white">{producto.marca_nombre || '-'}</span>
          </div>
        </div>

        {/* Tallas */}
        <div className="pt-2 border-t border-secondary-100 dark:border-slate-700">
          <p className="text-xs text-secondary-500 dark:text-slate-400 mb-1">Tallas:</p>
          <div className="flex flex-wrap gap-1">
            {Array.from({ length: 23 }, (_, i) => i + 21).map(talla => {
              const cantidad = producto[`talla_${talla}`] || 0
              if (cantidad === 0) return null
              return (
                <span 
                  key={talla}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 rounded text-xs"
                >
                  <span className="font-medium">{talla}</span>
                  <span className="text-primary-500">×{cantidad}</span>
                </span>
              )
            })}
          </div>
        </div>

        <div className="pt-2 flex justify-between items-center">
          <span className="text-xs text-secondary-500 dark:text-slate-400">Total pares:</span>
          <span className="font-bold text-primary-600 dark:text-primary-400">
            {producto.total || 0}
          </span>
        </div>
      </div>
    </div>
  )
}

/**
 * Preview card para orden
 */
export const OrdenPreviewCard = ({ orden, productos = [] }) => {
  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-bold text-secondary-900 dark:text-white">
          {orden.numero_orden}
        </h4>
        <span className={`badge ${
          orden.estado === 'completada' ? 'badge-success' :
          orden.estado === 'en_proceso' ? 'badge-info' :
          orden.estado === 'pendiente' ? 'badge-warning' :
          'badge-neutral'
        }`}>
          {orden.estado}
        </span>
      </div>

      <div className="space-y-2 text-sm mb-3">
        <div className="flex justify-between">
          <span className="text-secondary-500 dark:text-slate-400">Cliente:</span>
          <span className="text-secondary-900 dark:text-white">{orden.cliente_nombre || 'Sin cliente'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-secondary-500 dark:text-slate-400">Fecha:</span>
          <span className="text-secondary-900 dark:text-white">
            {new Date(orden.fecha_creacion).toLocaleDateString('es-EC')}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-secondary-500 dark:text-slate-400">Total pares:</span>
          <span className="font-bold text-primary-600 dark:text-primary-400">{orden.total_pares || 0}</span>
        </div>
      </div>

      {/* Lista de productos */}
      {productos.length > 0 && (
        <div className="pt-3 border-t border-secondary-100 dark:border-slate-700">
          <p className="text-xs text-secondary-500 dark:text-slate-400 mb-2">
            Productos ({productos.length}):
          </p>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {productos.slice(0, 5).map((p, idx) => (
              <div 
                key={idx}
                className="flex items-center justify-between text-xs bg-secondary-50 dark:bg-slate-700 rounded px-2 py-1"
              >
                <span className="truncate flex-1 text-secondary-900 dark:text-white">
                  {p.codigo}
                </span>
                <span className="text-secondary-500 dark:text-slate-400 ml-2">
                  {p.total} prs
                </span>
              </div>
            ))}
            {productos.length > 5 && (
              <p className="text-xs text-secondary-400 dark:text-slate-500 text-center">
                +{productos.length - 5} más...
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Imagen con zoom al hacer hover
 */
export const ImageZoom = ({ src, alt, className = '' }) => {
  const [showZoom, setShowZoom] = useState(false)
  const [coords, setCoords] = useState({ x: 0, y: 0 })
  const imgRef = useRef(null)

  const handleMouseMove = (e) => {
    const rect = imgRef.current?.getBoundingClientRect()
    if (rect) {
      let x = rect.right + 10
      let y = e.clientY - 100

      if (x + 300 > window.innerWidth) {
        x = rect.left - 310
      }
      if (y < 10) y = 10
      if (y + 200 > window.innerHeight) y = window.innerHeight - 210

      setCoords({ x, y })
    }
  }

  if (!src) return <span className="text-secondary-400">-</span>

  return (
    <>
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        className={`cursor-zoom-in ${className}`}
        onMouseEnter={() => setShowZoom(true)}
        onMouseLeave={() => setShowZoom(false)}
        onMouseMove={handleMouseMove}
      />
      {showZoom && (
        <div
          className="fixed z-50 w-72 h-72 bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-secondary-200 dark:border-slate-700 overflow-hidden animate-fade-in p-2"
          style={{
            left: coords.x,
            top: coords.y,
          }}
        >
          <img
            src={src}
            alt={alt}
            className="w-full h-full object-contain"
          />
        </div>
      )}
    </>
  )
}

export default HoverPreview
