import React, { useState, useRef, useCallback } from 'react'
import { Upload, FileSpreadsheet, X, Check, AlertCircle, ChevronRight, Eye } from 'lucide-react'
import Modal from './Modal'
import toast from 'react-hot-toast'

function ImportExcelModal({ isOpen, onClose, onImportComplete }) {
  const [step, setStep] = useState(1) // 1: upload, 2: preview, 3: mapping, 4: importing
  const [file, setFile] = useState(null)
  const [previewData, setPreviewData] = useState(null)
  const [columnMapping, setColumnMapping] = useState({})
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState(null)
  const fileInputRef = useRef(null)

  const expectedColumns = [
    { key: 'codigo', label: 'Código', required: true },
    { key: 'color', label: 'Color', required: false },
    { key: 'marca', label: 'Marca', required: false },
    { key: 'capellada', label: 'Capellada', required: false },
    { key: 'forro', label: 'Forro', required: false },
    { key: 'suela', label: 'Suela', required: false },
    // Tallas
    ...Array.from({ length: 23 }, (_, i) => ({
      key: `talla_${i + 21}`,
      label: `Talla ${i + 21}`,
      required: false,
      isTalla: true
    }))
  ]

  const handleFileSelect = async (e) => {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile) return

    // Verificar extensión
    const ext = selectedFile.name.split('.').pop().toLowerCase()
    if (!['xlsx', 'xls'].includes(ext)) {
      toast.error('Solo se permiten archivos Excel (.xlsx, .xls)')
      return
    }

    setFile(selectedFile)
    
    // Leer preview del archivo
    try {
      const reader = new FileReader()
      reader.onload = async (event) => {
        const arrayBuffer = event.target.result
        // Enviar a Electron para parsear
        const result = await window.electronAPI.excel.preview(Array.from(new Uint8Array(arrayBuffer)))
        if (result && result.headers) {
          setPreviewData(result)
          // Auto-mapear columnas que coincidan
          autoMapColumns(result.headers)
          setStep(2)
        } else {
          toast.error('No se pudo leer el archivo Excel')
        }
      }
      reader.readAsArrayBuffer(selectedFile)
    } catch (error) {
      toast.error('Error al leer el archivo')
      console.error(error)
    }
  }

  const autoMapColumns = (headers) => {
    const mapping = {}
    const normalizedHeaders = headers.map(h => h?.toString().toLowerCase().trim())
    
    expectedColumns.forEach(col => {
      // Buscar coincidencia exacta o parcial
      const matchIndex = normalizedHeaders.findIndex(h => {
        if (!h) return false
        if (h === col.key) return true
        if (h === col.label.toLowerCase()) return true
        if (col.isTalla && h.includes(col.key.replace('talla_', ''))) return true
        if (h.includes(col.key)) return true
        return false
      })
      
      if (matchIndex >= 0) {
        mapping[col.key] = headers[matchIndex]
      }
    })
    
    setColumnMapping(mapping)
  }

  const handleColumnMap = (expectedKey, excelColumn) => {
    setColumnMapping(prev => ({
      ...prev,
      [expectedKey]: excelColumn
    }))
  }

  const handleImport = async () => {
    setImporting(true)
    setStep(4)
    
    try {
      // Enviar datos a Electron para importar
      const result = await window.electronAPI.excel.importWithMapping({
        filePath: file.path || file.name,
        mapping: columnMapping,
        data: previewData.rows
      })
      
      setImportResult(result)
      
      if (result.success) {
        toast.success(`Se importaron ${result.imported} productos`)
        if (onImportComplete) {
          onImportComplete(result)
        }
      } else {
        toast.error(result.error || 'Error en la importación')
      }
    } catch (error) {
      toast.error('Error al importar')
      setImportResult({ success: false, error: error.message })
    } finally {
      setImporting(false)
    }
  }

  const handleClose = () => {
    setStep(1)
    setFile(null)
    setPreviewData(null)
    setColumnMapping({})
    setImportResult(null)
    onClose()
  }

  const renderStep1 = () => (
    <div className="space-y-4">
      <div
        onClick={() => fileInputRef.current?.click()}
        className="border-2 border-dashed border-secondary-300 rounded-xl p-12 text-center cursor-pointer hover:border-primary-500 hover:bg-primary-50 transition-all"
      >
        <FileSpreadsheet className="w-16 h-16 mx-auto text-secondary-400 mb-4" />
        <p className="text-lg font-medium text-secondary-700">
          Arrastra un archivo Excel aquí
        </p>
        <p className="text-secondary-500 mt-1">o haz clic para seleccionar</p>
        <p className="text-sm text-secondary-400 mt-3">
          Formatos soportados: .xlsx, .xls
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls"
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      <div className="bg-secondary-50 rounded-xl p-4">
        <h4 className="font-medium text-secondary-700 mb-2">Formato esperado:</h4>
        <p className="text-sm text-secondary-600">
          El archivo debe contener columnas con: Código, Color, Marca, y columnas de tallas (21-43).
        </p>
        <button
          onClick={async () => {
            try {
              await window.electronAPI.excel.downloadTemplate()
              toast.success('Plantilla descargada')
            } catch (e) {
              toast.error('Error al descargar')
            }
          }}
          className="btn btn-sm btn-secondary mt-3"
        >
          <Upload className="w-3 h-3" />
          Descargar Plantilla
        </button>
      </div>
    </div>
  )

  const renderStep2 = () => (
    <div className="space-y-4">
      <div className="flex items-center gap-3 p-3 bg-success-50 text-success-700 rounded-lg">
        <Check className="w-5 h-5" />
        <span>Archivo cargado: <strong>{file?.name}</strong></span>
      </div>

      <div>
        <h4 className="font-medium text-secondary-700 mb-2">Vista Previa (primeras 5 filas)</h4>
        <div className="overflow-x-auto border rounded-lg">
          <table className="table text-sm">
            <thead>
              <tr>
                {previewData?.headers?.map((h, i) => (
                  <th key={i} className="whitespace-nowrap">{h || `Columna ${i + 1}`}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {previewData?.rows?.slice(0, 5).map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j} className="whitespace-nowrap">{cell ?? '-'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-secondary-500 mt-2">
          Total: {previewData?.rows?.length || 0} filas encontradas
        </p>
      </div>

      <div className="flex justify-between">
        <button onClick={() => setStep(1)} className="btn btn-secondary">
          Atrás
        </button>
        <button onClick={() => setStep(3)} className="btn btn-primary">
          Configurar Mapeo <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  )

  const renderStep3 = () => (
    <div className="space-y-4">
      <div className="bg-secondary-50 rounded-lg p-3">
        <p className="text-sm text-secondary-600">
          Relaciona las columnas de tu archivo con los campos del sistema.
          Las columnas marcadas con * son obligatorias.
        </p>
      </div>

      <div className="max-h-96 overflow-y-auto space-y-2">
        {/* Campos principales */}
        <div className="font-medium text-secondary-700 mb-2">Campos Principales</div>
        {expectedColumns.filter(c => !c.isTalla).map(col => (
          <div key={col.key} className="flex items-center gap-3 p-2 bg-white border rounded-lg">
            <div className="w-32 flex-shrink-0">
              <span className={col.required ? 'font-medium' : ''}>
                {col.label} {col.required && <span className="text-danger-500">*</span>}
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-secondary-400" />
            <select
              value={columnMapping[col.key] || ''}
              onChange={(e) => handleColumnMap(col.key, e.target.value)}
              className="input input-sm flex-1"
            >
              <option value="">-- No mapear --</option>
              {previewData?.headers?.map((h, i) => (
                <option key={i} value={h}>{h || `Columna ${i + 1}`}</option>
              ))}
            </select>
            {columnMapping[col.key] && (
              <Check className="w-4 h-4 text-success-500" />
            )}
          </div>
        ))}

        {/* Tallas */}
        <div className="font-medium text-secondary-700 mt-4 mb-2">Tallas</div>
        <div className="grid grid-cols-2 gap-2">
          {expectedColumns.filter(c => c.isTalla).map(col => (
            <div key={col.key} className="flex items-center gap-2 p-2 bg-white border rounded-lg">
              <span className="w-16 text-sm">{col.label}</span>
              <select
                value={columnMapping[col.key] || ''}
                onChange={(e) => handleColumnMap(col.key, e.target.value)}
                className="input input-sm flex-1 text-sm"
              >
                <option value="">--</option>
                {previewData?.headers?.map((h, i) => (
                  <option key={i} value={h}>{h}</option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-between pt-4 border-t">
        <button onClick={() => setStep(2)} className="btn btn-secondary">
          Atrás
        </button>
        <button 
          onClick={handleImport} 
          className="btn btn-primary"
          disabled={!columnMapping.codigo}
        >
          Importar Datos
        </button>
      </div>
    </div>
  )

  const renderStep4 = () => (
    <div className="space-y-4 text-center py-8">
      {importing ? (
        <>
          <div className="spinner text-primary-500 mx-auto w-12 h-12"></div>
          <p className="text-lg font-medium">Importando datos...</p>
          <p className="text-secondary-500">Por favor espera</p>
        </>
      ) : importResult?.success ? (
        <>
          <div className="w-16 h-16 bg-success-100 rounded-full flex items-center justify-center mx-auto">
            <Check className="w-8 h-8 text-success-500" />
          </div>
          <p className="text-lg font-medium text-success-700">¡Importación Exitosa!</p>
          <div className="text-secondary-600">
            <p>{importResult.imported} productos importados</p>
            {importResult.skipped > 0 && (
              <p className="text-warning-600">{importResult.skipped} filas omitidas</p>
            )}
          </div>
          <button onClick={handleClose} className="btn btn-primary mt-4">
            Cerrar
          </button>
        </>
      ) : (
        <>
          <div className="w-16 h-16 bg-danger-100 rounded-full flex items-center justify-center mx-auto">
            <AlertCircle className="w-8 h-8 text-danger-500" />
          </div>
          <p className="text-lg font-medium text-danger-700">Error en la Importación</p>
          <p className="text-secondary-600">{importResult?.error || 'Error desconocido'}</p>
          <button onClick={() => setStep(3)} className="btn btn-secondary mt-4">
            Intentar de nuevo
          </button>
        </>
      )}
    </div>
  )

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={
        step === 1 ? 'Importar desde Excel' :
        step === 2 ? 'Vista Previa del Archivo' :
        step === 3 ? 'Mapeo de Columnas' :
        'Importando...'
      }
      size="lg"
    >
      {/* Progress Steps */}
      {step < 4 && (
        <div className="flex items-center justify-center gap-2 mb-6">
          {[1, 2, 3].map(s => (
            <React.Fragment key={s}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium
                ${step >= s ? 'bg-primary-500 text-white' : 'bg-secondary-200 text-secondary-500'}`}
              >
                {s}
              </div>
              {s < 3 && (
                <div className={`w-12 h-1 rounded ${step > s ? 'bg-primary-500' : 'bg-secondary-200'}`} />
              )}
            </React.Fragment>
          ))}
        </div>
      )}

      {step === 1 && renderStep1()}
      {step === 2 && renderStep2()}
      {step === 3 && renderStep3()}
      {step === 4 && renderStep4()}
    </Modal>
  )
}

export default ImportExcelModal
