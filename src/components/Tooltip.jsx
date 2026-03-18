import React, { useState, useRef, useEffect } from 'react'

/**
 * Componente Tooltip reutilizable
 * @param {string} content - Texto del tooltip
 * @param {string} position - Posición: 'top' | 'bottom' | 'left' | 'right'
 * @param {string} delay - Delay en ms antes de mostrar
 */
const Tooltip = ({ 
  children, 
  content, 
  position = 'top',
  delay = 200,
  className = ''
}) => {
  const [show, setShow] = useState(false)
  const [coords, setCoords] = useState({ x: 0, y: 0 })
  const triggerRef = useRef(null)
  const tooltipRef = useRef(null)
  const timeoutRef = useRef(null)

  const showTooltip = () => {
    timeoutRef.current = setTimeout(() => {
      setShow(true)
    }, delay)
  }

  const hideTooltip = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    setShow(false)
  }

  useEffect(() => {
    if (show && triggerRef.current && tooltipRef.current) {
      const triggerRect = triggerRef.current.getBoundingClientRect()
      const tooltipRect = tooltipRef.current.getBoundingClientRect()

      let x = 0
      let y = 0

      switch (position) {
        case 'top':
          x = triggerRect.left + (triggerRect.width - tooltipRect.width) / 2
          y = triggerRect.top - tooltipRect.height - 8
          break
        case 'bottom':
          x = triggerRect.left + (triggerRect.width - tooltipRect.width) / 2
          y = triggerRect.bottom + 8
          break
        case 'left':
          x = triggerRect.left - tooltipRect.width - 8
          y = triggerRect.top + (triggerRect.height - tooltipRect.height) / 2
          break
        case 'right':
          x = triggerRect.right + 8
          y = triggerRect.top + (triggerRect.height - tooltipRect.height) / 2
          break
      }

      // Ajustar si sale de la pantalla
      x = Math.max(8, Math.min(x, window.innerWidth - tooltipRect.width - 8))
      y = Math.max(8, Math.min(y, window.innerHeight - tooltipRect.height - 8))

      setCoords({ x, y })
    }
  }, [show, position])

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  if (!content) return children

  return (
    <>
      <div
        ref={triggerRef}
        onMouseEnter={showTooltip}
        onMouseLeave={hideTooltip}
        onFocus={showTooltip}
        onBlur={hideTooltip}
        className={`inline-flex ${className}`}
      >
        {children}
      </div>
      {show && (
        <div
          ref={tooltipRef}
          className="fixed z-[9999] px-2 py-1 text-xs font-medium text-white bg-gray-900 dark:bg-slate-700 rounded shadow-lg pointer-events-none animate-fade-in whitespace-nowrap"
          style={{
            left: coords.x,
            top: coords.y,
          }}
        >
          {content}
          {/* Arrow */}
          <div 
            className={`absolute w-2 h-2 bg-gray-900 dark:bg-slate-700 transform rotate-45 ${
              position === 'top' ? 'bottom-[-4px] left-1/2 -translate-x-1/2' :
              position === 'bottom' ? 'top-[-4px] left-1/2 -translate-x-1/2' :
              position === 'left' ? 'right-[-4px] top-1/2 -translate-y-1/2' :
              'left-[-4px] top-1/2 -translate-y-1/2'
            }`}
          />
        </div>
      )}
    </>
  )
}

// Variante: Tooltip con icono de ayuda
export const HelpTooltip = ({ content, position = 'top' }) => (
  <Tooltip content={content} position={position}>
    <button 
      type="button"
      className="w-4 h-4 rounded-full bg-secondary-200 dark:bg-slate-600 text-secondary-500 dark:text-slate-400 text-xs flex items-center justify-center hover:bg-secondary-300 dark:hover:bg-slate-500 transition-colors"
      aria-label="Ayuda"
    >
      ?
    </button>
  </Tooltip>
)

// Variante: Label con tooltip de ayuda
export const LabelWithHelp = ({ label, help, htmlFor, required }) => (
  <label htmlFor={htmlFor} className="flex items-center gap-1.5 text-sm font-medium text-secondary-700 dark:text-slate-300">
    {label}
    {required && <span className="text-red-500">*</span>}
    {help && <HelpTooltip content={help} />}
  </label>
)

export default Tooltip
