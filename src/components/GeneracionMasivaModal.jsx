import React, { useState, useEffect } from 'react'
import { 
  Printer, FileDown, CheckSquare, Square, ChevronDown, 
  Loader2, X, Eye, AlertCircle 
} from 'lucide-react'
import Modal from './Modal'

/**
 * Modal para generación masiva de etiquetas PDF
 */
function GeneracionMasivaModal({ isOpen, onClose, ordenes = [] }) {
  const [selectedOrdenes, setSelectedOrdenes] = useState([])
  const [selectAll, setSelectAll] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const [plantillas, setPlantillas] = useState([])
  const [selectedPlantilla, setSelectedPlantilla] = useState('')
  const [outputType, setOutputType] = useState('combined') // combined, separate
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (isOpen) {
      loadPlantillas()
      setSelectedOrdenes([])
      setSelectAll(false)
      setResult(null)
    }
  }, [isOpen])

  const loadPlantillas = async () => {
    try {
      const data = await window.electronAPI.plantillas.getAll()
      setPlantillas(data || [])
      if (data?.length > 0) {
        setSelectedPlantilla(data[0].id)
      }
    } catch (error) {
      console.error('Error cargando plantillas:', error)
    }
  }

  const handleToggleOrden = (ordenId) => {
    setSelectedOrdenes(prev => 
      prev.includes(ordenId) 
        ? prev.filter(id => id !== ordenId)
        : [...prev, ordenId]
    )
  }

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedOrdenes([])
    } else {
      setSelectedOrdenes(ordenes.map(o => o.id))
    }
    setSelectAll(!selectAll)
  }

  const handleGenerate = async () => {
    if (selectedOrdenes.length === 0) {
      setResult({ error: 'Selecciona al menos una orden' })
      return
    }

    setGenerating(true)
    setProgress({ current: 0, total: selectedOrdenes.length })
    setResult(null)

    try {
      const ordenesData = ordenes.filter(o => selectedOrdenes.includes(o.id))
      
      if (outputType === 'combined') {
        // Generar un solo PDF con todas las órdenes
        const allProducts = []
        
        for (let i = 0; i < ordenesData.length; i++) {
          const orden = ordenesData[i]
          setProgress({ current: i + 1, total: ordenesData.length })
          
          // Obtener productos de cada orden
          const productos = await window.electronAPI.productos.getByOrden(orden.id)
          allProducts.push(...productos.map(p => ({
            ...p,
            numero_orden: orden.numero_orden,
            cliente_nombre: orden.cliente_nombre
          })))
        }

        // Generar PDF combinado
        const pdfResult = await window.electronAPI.pdf.generate(
          allProducts, 
          'etiquetas',
          selectedPlantilla
        )

        if (pdfResult?.success) {
          setResult({ 
            success: true, 
            message: `PDF generado con ${allProducts.length} productos de ${selectedOrdenes.length} órdenes`,
            pdfBase64: pdfResult.base64
          })
        } else {
          setResult({ error: pdfResult?.error || 'Error generando PDF' })
        }
      } else {
        // Generar PDFs separados
        const results = []
        
        for (let i = 0; i < ordenesData.length; i++) {
          const orden = ordenesData[i]
          setProgress({ current: i + 1, total: ordenesData.length })
          
          const productos = await window.electronAPI.productos.getByOrden(orden.id)
          const pdfResult = await window.electronAPI.pdf.generate(
            productos.map(p => ({ ...p, numero_orden: orden.numero_orden })),
            'etiquetas',
            selectedPlantilla
          )
          
          results.push({
            orden: orden.numero_orden,
            success: pdfResult?.success,
            base64: pdfResult?.base64
          })
        }

        const successful = results.filter(r => r.success).length
        setResult({
          success: true,
          message: `${successful} de ${results.length} PDFs generados correctamente`,
          pdfs: results
        })
      }
    } catch (error) {
      console.error('Error en generación masiva:', error)
      setResult({ error: error.message })
    } finally {
      setGenerating(false)
    }
  }

  const handleSavePDF = async () => {
    if (result?.pdfBase64) {
      await window.electronAPI.pdf.save(result.pdfBase64)
    }
  }

  const handlePrint = async () => {
    if (result?.pdfBase64) {
      await window.electronAPI.pdf.print(result.pdfBase64)
    }
  }

  // Filtrar órdenes que tienen productos
  const ordenesConProductos = ordenes.filter(o => o.total_pares > 0)

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Generación Masiva de Etiquetas" size="lg">
      <div className="space-y-6">
        {/* Opciones de generación */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300 mb-2">
              Plantilla
            </label>
            <select
              value={selectedPlantilla}
              onChange={(e) => setSelectedPlantilla(e.target.value)}
              className="input w-full"
              disabled={generating}
            >
              {plantillas.map(p => (
                <option key={p.id} value={p.id}>{p.nombre}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300 mb-2">
              Tipo de salida
            </label>
            <select
              value={outputType}
              onChange={(e) => setOutputType(e.target.value)}
              className="input w-full"
              disabled={generating}
            >
              <option value="combined">PDF combinado (todo en uno)</option>
              <option value="separate">PDFs separados (por orden)</option>
            </select>
          </div>
        </div>

        {/* Lista de órdenes */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-medium text-secondary-700 dark:text-slate-300">
              Seleccionar Órdenes ({selectedOrdenes.length} de {ordenesConProductos.length})
            </label>
            <button
              onClick={handleSelectAll}
              className="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 flex items-center gap-1"
              disabled={generating}
            >
              {selectAll ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
              {selectAll ? 'Deseleccionar todo' : 'Seleccionar todo'}
            </button>
          </div>
          
          <div className="border border-secondary-200 dark:border-slate-700 rounded-xl max-h-64 overflow-y-auto">
            {ordenesConProductos.length === 0 ? (
              <div className="p-4 text-center text-secondary-500 dark:text-slate-400">
                No hay órdenes con productos
              </div>
            ) : (
              ordenesConProductos.map(orden => (
                <label
                  key={orden.id}
                  className={`flex items-center gap-3 p-3 hover:bg-secondary-50 dark:hover:bg-slate-700 cursor-pointer border-b border-secondary-100 dark:border-slate-700 last:border-b-0 ${
                    selectedOrdenes.includes(orden.id) ? 'bg-primary-50 dark:bg-primary-900/20' : ''
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedOrdenes.includes(orden.id)}
                    onChange={() => handleToggleOrden(orden.id)}
                    disabled={generating}
                    className="w-4 h-4 text-primary-600 rounded border-secondary-300 focus:ring-primary-500"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-secondary-900 dark:text-white">
                      {orden.numero_orden}
                    </p>
                    <p className="text-sm text-secondary-500 dark:text-slate-400 truncate">
                      {orden.cliente_nombre || 'Sin cliente'} • {orden.total_pares} pares
                    </p>
                  </div>
                  <span className={`badge ${
                    orden.estado === 'completada' ? 'badge-success' :
                    orden.estado === 'en_proceso' ? 'badge-info' :
                    orden.estado === 'pendiente' ? 'badge-warning' :
                    'badge-neutral'
                  }`}>
                    {orden.estado}
                  </span>
                </label>
              ))
            )}
          </div>
        </div>

        {/* Progreso */}
        {generating && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-secondary-600 dark:text-slate-400">
                Procesando orden {progress.current} de {progress.total}...
              </span>
              <span className="font-medium text-primary-600">
                {Math.round((progress.current / progress.total) * 100)}%
              </span>
            </div>
            <div className="h-2 bg-secondary-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary-500 transition-all duration-300"
                style={{ width: `${(progress.current / progress.total) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Resultado */}
        {result && (
          <div className={`p-4 rounded-xl ${
            result.error 
              ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
              : 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
          }`}>
            {result.error ? (
              <div className="flex items-center gap-2 text-red-700 dark:text-red-400">
                <AlertCircle className="w-5 h-5" />
                <span>{result.error}</span>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-green-700 dark:text-green-400 font-medium">
                  ✓ {result.message}
                </p>
                {result.pdfBase64 && (
                  <div className="flex gap-2">
                    <button onClick={handleSavePDF} className="btn btn-secondary text-sm">
                      <FileDown className="w-4 h-4 mr-1" />
                      Guardar PDF
                    </button>
                    <button onClick={handlePrint} className="btn btn-primary text-sm">
                      <Printer className="w-4 h-4 mr-1" />
                      Imprimir
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Acciones */}
        <div className="flex justify-end gap-3 pt-4 border-t border-secondary-200 dark:border-slate-700">
          <button
            onClick={onClose}
            className="btn btn-secondary"
            disabled={generating}
          >
            Cerrar
          </button>
          <button
            onClick={handleGenerate}
            disabled={generating || selectedOrdenes.length === 0}
            className="btn btn-primary flex items-center gap-2"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generando...
              </>
            ) : (
              <>
                <FileDown className="w-4 h-4" />
                Generar PDF{selectedOrdenes.length > 1 ? 's' : ''}
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  )
}

export default GeneracionMasivaModal
