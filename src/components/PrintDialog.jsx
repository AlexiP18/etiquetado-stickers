import React, { useState, useEffect } from 'react'
import { Printer, Monitor, Settings, Loader2, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react'
import Modal from './Modal'

/**
 * Modal de diálogo de impresión con selección de impresora
 */
function PrintDialog({ isOpen, onClose, pdfBase64, title = 'Imprimir Documento' }) {
  const [printers, setPrinters] = useState([])
  const [selectedPrinter, setSelectedPrinter] = useState('')
  const [loading, setLoading] = useState(true)
  const [printing, setPrinting] = useState(false)
  const [result, setResult] = useState(null)
  const [copies, setCopies] = useState(1)

  useEffect(() => {
    if (isOpen) {
      loadPrinters()
      setResult(null)
    }
  }, [isOpen])

  const loadPrinters = async () => {
    setLoading(true)
    try {
      const printerList = await window.electronAPI.system.getPrinters()
      setPrinters(printerList || [])
      
      // Seleccionar impresora por defecto
      const defaultPrinter = printerList?.find(p => p.isDefault)
      if (defaultPrinter) {
        setSelectedPrinter(defaultPrinter.name)
      } else if (printerList?.length > 0) {
        setSelectedPrinter(printerList[0].name)
      }
    } catch (error) {
      console.error('Error cargando impresoras:', error)
    } finally {
      setLoading(false)
    }
  }

  const handlePrint = async () => {
    setPrinting(true)
    setResult(null)

    try {
      // Imprimir las copias solicitadas
      for (let i = 0; i < copies; i++) {
        const printResult = await window.electronAPI.pdf.printDirect(pdfBase64, selectedPrinter)
        
        if (!printResult.success) {
          setResult({ 
            success: false, 
            message: printResult.error || 'Error al imprimir' 
          })
          return
        }
      }
      
      setResult({ 
        success: true, 
        message: `Documento enviado a ${selectedPrinter}${copies > 1 ? ` (${copies} copias)` : ''}` 
      })
      
      // Cerrar después de 2 segundos si fue exitoso
      setTimeout(() => {
        onClose()
      }, 2000)
    } catch (error) {
      setResult({ 
        success: false, 
        message: error.message 
      })
    } finally {
      setPrinting(false)
    }
  }

  const handleSystemDialog = async () => {
    setPrinting(true)
    try {
      await window.electronAPI.pdf.print(pdfBase64)
      onClose()
    } catch (error) {
      setResult({ success: false, message: error.message })
    } finally {
      setPrinting(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="md">
      <div className="space-y-6">
        {/* Selector de impresora */}
        <div>
          <label className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-secondary-700 dark:text-slate-300">
              Impresora
            </span>
            <button
              onClick={loadPrinters}
              className="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 flex items-center gap-1"
              disabled={loading}
            >
              <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              Actualizar
            </button>
          </label>
          
          {loading ? (
            <div className="flex items-center justify-center h-12 bg-secondary-50 dark:bg-slate-800 rounded-xl">
              <Loader2 className="w-5 h-5 animate-spin text-secondary-400" />
            </div>
          ) : printers.length === 0 ? (
            <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl text-center">
              <AlertCircle className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
              <p className="text-yellow-700 dark:text-yellow-400 text-sm">
                No se encontraron impresoras instaladas
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto border border-secondary-200 dark:border-slate-700 rounded-xl">
              {printers.map((printer, idx) => (
                <label
                  key={idx}
                  className={`flex items-center gap-3 p-3 cursor-pointer hover:bg-secondary-50 dark:hover:bg-slate-700 ${
                    selectedPrinter === printer.name ? 'bg-primary-50 dark:bg-primary-900/20' : ''
                  } ${idx > 0 ? 'border-t border-secondary-100 dark:border-slate-700' : ''}`}
                >
                  <input
                    type="radio"
                    name="printer"
                    value={printer.name}
                    checked={selectedPrinter === printer.name}
                    onChange={(e) => setSelectedPrinter(e.target.value)}
                    className="w-4 h-4 text-primary-600"
                  />
                  <Printer className="w-5 h-5 text-secondary-400" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-secondary-900 dark:text-white truncate">
                      {printer.name}
                    </p>
                    {printer.isDefault && (
                      <span className="text-xs text-primary-600 dark:text-primary-400">
                        Predeterminada
                      </span>
                    )}
                  </div>
                  {printer.status && (
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      printer.status === 0 ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {printer.status === 0 ? 'Lista' : 'Ocupada'}
                    </span>
                  )}
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Opciones */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300 mb-2">
              Copias
            </label>
            <input
              type="number"
              min="1"
              max="99"
              value={copies}
              onChange={(e) => setCopies(Math.max(1, Math.min(99, parseInt(e.target.value) || 1)))}
              className="input w-full"
            />
          </div>
        </div>

        {/* Resultado */}
        {result && (
          <div className={`flex items-center gap-3 p-4 rounded-xl ${
            result.success 
              ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
              : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
          }`}>
            {result.success ? (
              <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            )}
            <span className={result.success ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}>
              {result.message}
            </span>
          </div>
        )}

        {/* Acciones */}
        <div className="flex flex-col gap-3 pt-4 border-t border-secondary-200 dark:border-slate-700">
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="btn btn-secondary flex-1"
              disabled={printing}
            >
              Cancelar
            </button>
            <button
              onClick={handlePrint}
              disabled={printing || !selectedPrinter || printers.length === 0}
              className="btn btn-primary flex-1 flex items-center justify-center gap-2"
            >
              {printing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Imprimiendo...
                </>
              ) : (
                <>
                  <Printer className="w-4 h-4" />
                  Imprimir
                </>
              )}
            </button>
          </div>
          
          <button
            onClick={handleSystemDialog}
            disabled={printing}
            className="text-sm text-secondary-500 dark:text-slate-400 hover:text-secondary-700 dark:hover:text-slate-300 flex items-center justify-center gap-2"
          >
            <Monitor className="w-4 h-4" />
            Usar diálogo del sistema
          </button>
        </div>
      </div>
    </Modal>
  )
}

export default PrintDialog
