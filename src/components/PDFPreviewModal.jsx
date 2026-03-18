import React, { useState, useEffect, useRef, useCallback } from 'react'
import { X, Download, Printer, ZoomIn, ZoomOut, ChevronLeft, ChevronRight, Settings, Check, Maximize2, Minimize2 } from 'lucide-react'
import Modal from './Modal'
import toast from 'react-hot-toast'

// Importar PDF.js desde CDN
const loadPDFJS = () => {
  return new Promise((resolve, reject) => {
    if (window.pdfjsLib) {
      resolve(window.pdfjsLib)
      return
    }
    
    const script = document.createElement('script')
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'
    script.onload = () => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'
      resolve(window.pdfjsLib)
    }
    script.onerror = reject
    document.head.appendChild(script)
  })
}

function PDFPreviewModal({ isOpen, onClose, productos, tipoEtiqueta, plantillaId }) {
  const [loading, setLoading] = useState(true)
  const [pdfData, setPdfData] = useState(null)
  const [pdfBase64, setPdfBase64] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [zoom, setZoom] = useState(100)
  const [error, setError] = useState(null)
  const [showPrintOptions, setShowPrintOptions] = useState(false)
  const [printers, setPrinters] = useState([])
  const [selectedPrinter, setSelectedPrinter] = useState('')
  const [printing, setPrinting] = useState(false)
  const [pdfDoc, setPdfDoc] = useState(null)
  const [pageRendering, setPageRendering] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const canvasRef = useRef(null)
  const containerRef = useRef(null)

  useEffect(() => {
    if (isOpen && productos?.length > 0) {
      generatePreview()
      loadPrinters()
    }
    return () => {
      if (pdfDoc) {
        pdfDoc.destroy?.()
      }
    }
  }, [isOpen, productos, tipoEtiqueta, plantillaId])

  const loadPrinters = async () => {
    try {
      const printerList = await window.electronAPI.system.getPrinters()
      setPrinters(printerList || [])
      // Auto-select default printer
      const defaultPrinter = printerList?.find(p => p.isDefault)
      if (defaultPrinter) {
        setSelectedPrinter(defaultPrinter.name)
      }
    } catch (error) {
      console.error('Error loading printers:', error)
    }
  }

  // Renderizar una página específica en el canvas
  const renderPage = useCallback(async (pageNum) => {
    if (!pdfDoc || !canvasRef.current || pageRendering) return
    
    setPageRendering(true)
    
    try {
      const page = await pdfDoc.getPage(pageNum)
      const canvas = canvasRef.current
      const ctx = canvas.getContext('2d')
      
      // Calcular escala basada en zoom
      const baseScale = 1.5
      const scale = baseScale * (zoom / 100)
      const viewport = page.getViewport({ scale })
      
      // Ajustar tamaño del canvas
      canvas.width = viewport.width
      canvas.height = viewport.height
      
      // Renderizar la página
      const renderContext = {
        canvasContext: ctx,
        viewport: viewport
      }
      
      await page.render(renderContext).promise
      setCurrentPage(pageNum)
    } catch (err) {
      console.error('Error rendering page:', err)
    } finally {
      setPageRendering(false)
    }
  }, [pdfDoc, zoom, pageRendering])

  // Re-renderizar cuando cambia el zoom
  useEffect(() => {
    if (pdfDoc && currentPage) {
      renderPage(currentPage)
    }
  }, [zoom])

  const generatePreview = async () => {
    setLoading(true)
    setError(null)
    
    try {
      // Cargar PDF.js
      const pdfjsLib = await loadPDFJS()
      
      const result = await window.electronAPI.pdf.preview(productos, tipoEtiqueta, plantillaId)
      
      console.log('PDF Preview result:', result)
      
      if (result.success) {
        // El backend devuelve pdfBase64, no base64
        const base64Data = result.pdfBase64
        
        if (!base64Data) {
          console.error('pdfBase64 is missing from result:', result)
          throw new Error('No se recibió el PDF del servidor')
        }
        
        setPdfData(`data:application/pdf;base64,${base64Data}`)
        setPdfBase64(base64Data)
        
        // Cargar el PDF con PDF.js
        const pdfData = atob(base64Data)
        const pdfArray = new Uint8Array(pdfData.length)
        for (let i = 0; i < pdfData.length; i++) {
          pdfArray[i] = pdfData.charCodeAt(i)
        }
        
        const loadingTask = pdfjsLib.getDocument({ data: pdfArray })
        const pdf = await loadingTask.promise
        
        setPdfDoc(pdf)
        setTotalPages(pdf.numPages)
        setCurrentPage(1)
        
        // Renderizar primera página
        setTimeout(() => {
          renderPage(1)
        }, 100)
      } else {
        setError(result.error || 'Error al generar preview')
      }
    } catch (err) {
      setError('Error al generar la vista previa')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = async () => {
    try {
      const result = await window.electronAPI.pdf.generate(productos, tipoEtiqueta, plantillaId)
      if (result.success) {
        const saveResult = await window.electronAPI.pdf.save(result.buffer)
        if (saveResult) {
          toast.success(`PDF guardado: ${result.totalEtiquetas} etiquetas`)
        }
      } else {
        toast.error(result.error)
      }
    } catch (error) {
      toast.error('Error al descargar PDF')
    }
  }

  const handlePrint = async () => {
    if (!pdfBase64) {
      toast.error('No hay PDF para imprimir')
      return
    }
    
    setPrinting(true)
    try {
      const result = await window.electronAPI.pdf.print(pdfBase64)
      if (result.success) {
        toast.success('Enviado a impresora')
        setShowPrintOptions(false)
      } else {
        toast.error(result.error || 'Error al imprimir')
      }
    } catch (error) {
      toast.error('Error al imprimir')
    } finally {
      setPrinting(false)
    }
  }

  const handleDirectPrint = async () => {
    if (!pdfBase64) {
      toast.error('No hay PDF para imprimir')
      return
    }
    
    if (!selectedPrinter) {
      toast.error('Selecciona una impresora')
      return
    }
    
    setPrinting(true)
    try {
      const result = await window.electronAPI.pdf.printDirect(pdfBase64, selectedPrinter)
      if (result.success) {
        toast.success(`Imprimiendo en ${selectedPrinter}`)
        setShowPrintOptions(false)
      } else {
        toast.error(result.error || 'Error al imprimir')
      }
    } catch (error) {
      toast.error('Error al imprimir')
    } finally {
      setPrinting(false)
    }
  }

  const goToPrevPage = () => {
    if (currentPage > 1 && pdfDoc) {
      renderPage(currentPage - 1)
    }
  }

  const goToNextPage = () => {
    if (currentPage < totalPages && pdfDoc) {
      renderPage(currentPage + 1)
    }
  }

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen)
  }

  const totalPares = productos?.reduce((sum, p) => {
    let pares = 0
    for (let t = 21; t <= 43; t++) {
      pares += (p[`talla_${t}`] || 0)
    }
    return sum + pares
  }, 0) || 0

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Vista Previa de Etiquetas"
      size="xl"
    >
      <div className="space-y-4">
        {/* Info Bar */}
        <div className="flex items-center justify-between bg-secondary-50 rounded-lg p-3">
          <div className="text-sm text-secondary-600">
            <span className="font-medium">{productos?.length || 0}</span> productos • 
            <span className="font-medium ml-1">{totalPares}</span> etiquetas a generar
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-secondary-500">Tipo:</span>
            <span className="badge badge-primary capitalize">{tipoEtiqueta}</span>
          </div>
        </div>

        {/* Preview Area */}
        <div 
          ref={containerRef}
          className={`relative bg-secondary-100 rounded-xl overflow-hidden transition-all ${
            isFullscreen ? 'fixed inset-4 z-50 rounded-xl' : ''
          }`} 
          style={{ minHeight: isFullscreen ? 'calc(100vh - 32px)' : '500px' }}
        >
          {/* Fullscreen toggle */}
          <button 
            onClick={toggleFullscreen}
            className="absolute top-2 right-2 z-10 p-2 bg-white/80 rounded-lg hover:bg-white transition-colors shadow-sm"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          
          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="spinner text-primary-500 w-12 h-12 mx-auto"></div>
                <p className="mt-4 text-secondary-600">Generando vista previa...</p>
              </div>
            </div>
          ) : error ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center text-danger-600">
                <p className="font-medium">Error al generar preview</p>
                <p className="text-sm mt-1">{error}</p>
                <button onClick={generatePreview} className="btn btn-secondary btn-sm mt-4">
                  Reintentar
                </button>
              </div>
            </div>
          ) : pdfDoc ? (
            <div 
              className="flex items-center justify-center p-4 overflow-auto" 
              style={{ maxHeight: isFullscreen ? 'calc(100vh - 100px)' : '500px' }}
            >
              <div className="relative">
                {pageRendering && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/50 z-10">
                    <div className="spinner text-primary-500 w-8 h-8"></div>
                  </div>
                )}
                <canvas 
                  ref={canvasRef} 
                  className="bg-white shadow-lg rounded-lg"
                  style={{ maxWidth: '100%', height: 'auto' }}
                />
              </div>
            </div>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <p className="text-secondary-500">No hay datos para previsualizar</p>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between border-t pt-4">
          <div className="flex items-center gap-2">
            {/* Zoom */}
            <button 
              onClick={() => setZoom(z => Math.max(50, z - 25))}
              className="btn btn-secondary btn-sm"
              disabled={zoom <= 50}
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-sm text-secondary-600 w-16 text-center">{zoom}%</span>
            <button 
              onClick={() => setZoom(z => Math.min(200, z + 25))}
              className="btn btn-secondary btn-sm"
              disabled={zoom >= 200}
            >
              <ZoomIn className="w-4 h-4" />
            </button>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center gap-2 ml-4 pl-4 border-l">
                <button 
                  onClick={goToPrevPage}
                  className="btn btn-secondary btn-sm"
                  disabled={currentPage <= 1 || pageRendering}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm text-secondary-600">
                  {currentPage} / {totalPages}
                </span>
                <button 
                  onClick={goToNextPage}
                  className="btn btn-secondary btn-sm"
                  disabled={currentPage >= totalPages || pageRendering}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button onClick={onClose} className="btn btn-secondary">
              Cerrar
            </button>
            <div className="relative">
              <button 
                onClick={() => setShowPrintOptions(!showPrintOptions)} 
                className="btn btn-secondary"
                disabled={loading || !pdfBase64}
              >
                <Printer className="w-4 h-4" />
                Imprimir
              </button>
              
              {/* Print Options Dropdown */}
              {showPrintOptions && (
                <div className="absolute bottom-full mb-2 right-0 w-72 bg-white rounded-xl shadow-xl border border-secondary-200 overflow-hidden z-50">
                  <div className="p-3 bg-secondary-50 border-b">
                    <h4 className="font-medium text-secondary-900">Opciones de Impresión</h4>
                  </div>
                  
                  <div className="p-4 space-y-4">
                    {/* Printer selection */}
                    <div>
                      <label className="block text-sm font-medium text-secondary-700 mb-1">
                        Impresora
                      </label>
                      <select
                        value={selectedPrinter}
                        onChange={e => setSelectedPrinter(e.target.value)}
                        className="input w-full text-sm"
                      >
                        <option value="">Seleccionar impresora</option>
                        {printers.map((printer, idx) => (
                          <option key={idx} value={printer.name}>
                            {printer.name} {printer.isDefault ? '(Predeterminada)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    
                    {/* Print actions */}
                    <div className="flex flex-col gap-2">
                      <button
                        onClick={handlePrint}
                        disabled={printing}
                        className="btn btn-secondary btn-sm justify-center"
                      >
                        <Settings className="w-4 h-4" />
                        {printing ? 'Imprimiendo...' : 'Abrir Diálogo de Impresión'}
                      </button>
                      
                      <button
                        onClick={handleDirectPrint}
                        disabled={printing || !selectedPrinter}
                        className="btn btn-primary btn-sm justify-center"
                      >
                        <Check className="w-4 h-4" />
                        {printing ? 'Enviando...' : 'Imprimir Directamente'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <button onClick={handleDownload} className="btn btn-primary" disabled={loading || !pdfBase64}>
              <Download className="w-4 h-4" />
              Descargar PDF
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}

export default PDFPreviewModal
