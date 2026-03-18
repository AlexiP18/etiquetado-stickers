import React, { useState, useEffect, useCallback } from 'react'
import { Keyboard, X } from 'lucide-react'

// Definición de atajos de teclado
export const keyboardShortcuts = [
  { category: 'Navegación', shortcuts: [
    { keys: ['Ctrl', 'K'], description: 'Búsqueda global' },
    { keys: ['Ctrl', 'N'], description: 'Nueva orden' },
    { keys: ['Ctrl', ','], description: 'Configuración' },
    { keys: ['Esc'], description: 'Cerrar modal/búsqueda' },
  ]},
  { category: 'Editor', shortcuts: [
    { keys: ['Ctrl', 'S'], description: 'Guardar cambios' },
    { keys: ['Ctrl', 'Z'], description: 'Deshacer' },
    { keys: ['Ctrl', 'Shift', 'Z'], description: 'Rehacer' },
    { keys: ['Ctrl', 'P'], description: 'Vista previa PDF' },
  ]},
  { category: 'General', shortcuts: [
    { keys: ['?'], description: 'Mostrar atajos' },
    { keys: ['Ctrl', 'B'], description: 'Toggle sidebar' },
  ]},
]

// Componente Modal de atajos
export const KeyboardShortcutsModal = ({ isOpen, onClose }) => {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      <div className="flex min-h-full items-center justify-center p-4">
        <div 
          className="relative w-full max-w-lg bg-white dark:bg-slate-800 rounded-2xl shadow-2xl overflow-hidden animate-scale-in"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-secondary-200 dark:border-slate-700">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary-100 dark:bg-primary-900/30 rounded-xl">
                <Keyboard className="w-5 h-5 text-primary-600 dark:text-primary-400" />
              </div>
              <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">
                Atajos de Teclado
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-1 hover:bg-secondary-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-secondary-400 dark:text-slate-500" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 max-h-[60vh] overflow-y-auto">
            {keyboardShortcuts.map((category, idx) => (
              <div key={idx} className={idx > 0 ? 'mt-6' : ''}>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-secondary-500 dark:text-slate-400 mb-3">
                  {category.category}
                </h3>
                <div className="space-y-2">
                  {category.shortcuts.map((shortcut, sidx) => (
                    <div 
                      key={sidx}
                      className="flex items-center justify-between py-2"
                    >
                      <span className="text-secondary-700 dark:text-slate-300">
                        {shortcut.description}
                      </span>
                      <div className="flex items-center gap-1">
                        {shortcut.keys.map((key, kidx) => (
                          <React.Fragment key={kidx}>
                            <kbd className="px-2 py-1 text-xs font-medium bg-secondary-100 dark:bg-slate-700 text-secondary-700 dark:text-slate-300 rounded border border-secondary-200 dark:border-slate-600">
                              {key}
                            </kbd>
                            {kidx < shortcut.keys.length - 1 && (
                              <span className="text-secondary-400 dark:text-slate-500">+</span>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="px-6 py-3 bg-secondary-50 dark:bg-slate-700/50 border-t border-secondary-200 dark:border-slate-700">
            <p className="text-xs text-secondary-500 dark:text-slate-400 text-center">
              Presiona <kbd className="px-1 py-0.5 bg-white dark:bg-slate-600 rounded border border-secondary-200 dark:border-slate-600">?</kbd> en cualquier momento para ver esta ayuda
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

// Hook para manejar atajos de teclado
export const useKeyboardShortcuts = (shortcuts, deps = []) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ignorar si está en un input/textarea
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName) && !e.ctrlKey && !e.metaKey) {
        return
      }

      for (const shortcut of shortcuts) {
        const { key, ctrl, shift, alt, meta, action, preventDefault = true } = shortcut
        
        const keyMatch = e.key.toLowerCase() === key.toLowerCase()
        const ctrlMatch = (ctrl || false) === (e.ctrlKey || e.metaKey)
        const shiftMatch = (shift || false) === e.shiftKey
        const altMatch = (alt || false) === e.altKey

        if (keyMatch && ctrlMatch && shiftMatch && altMatch) {
          if (preventDefault) e.preventDefault()
          action(e)
          break
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, deps)
}

// Botón flotante para mostrar atajos
export const ShortcutsButton = ({ onClick }) => (
  <button
    onClick={onClick}
    className="fixed bottom-4 right-4 p-3 bg-white dark:bg-slate-800 shadow-lg rounded-full border border-secondary-200 dark:border-slate-700 hover:shadow-xl transition-all group z-40"
    aria-label="Atajos de teclado"
  >
    <Keyboard className="w-5 h-5 text-secondary-500 dark:text-slate-400 group-hover:text-primary-500 transition-colors" />
  </button>
)

// Provider que muestra el modal con ? key
export const KeyboardShortcutsProvider = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false)

  useKeyboardShortcuts([
    { key: '?', action: () => setIsOpen(true) },
  ], [])

  return (
    <>
      {children}
      <KeyboardShortcutsModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  )
}

export default KeyboardShortcutsModal
