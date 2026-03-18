import React, { useEffect, useState, useRef } from 'react'
import { Plus, Upload, Trash2, Search, Image as ImageIcon, Wand2, Download, Eye } from 'lucide-react'
import { useImagenesStore, useMarcasStore, useProductosStore } from '../stores'
import toast from 'react-hot-toast'
import Modal from '../components/Modal'

function Imagenes() {
  const { imagenes, fetchImagenes, createImagen, deleteImagen, loading } = useImagenesStore()
  const { marcas, fetchMarcas } = useMarcasStore()
  const { productos, fetchProductos } = useProductosStore()
  
  const [searchTerm, setSearchTerm] = useState('')
  const [filterMarca, setFilterMarca] = useState('')
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showPreviewModal, setShowPreviewModal] = useState(false)
  const [previewImage, setPreviewImage] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [convertingSketch, setConvertingSketch] = useState({})
  
  const fileInputRef = useRef(null)
  const [uploadData, setUploadData] = useState({
    files: [],
    marca_id: '',
    producto_id: '',
    tipo: 'original'
  })

  useEffect(() => {
    fetchImagenes()
    fetchMarcas()
    fetchProductos()
  }, [])

  const filteredImagenes = imagenes.filter(img => {
    const matchSearch = img.nombre?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchMarca = !filterMarca || img.marca_id === parseInt(filterMarca)
    return matchSearch && matchMarca
  })

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files)
    if (files.length === 0) return
    
    const previews = files.map(file => ({
      file,
      preview: URL.createObjectURL(file),
      name: file.name
    }))
    
    setUploadData({ ...uploadData, files: [...uploadData.files, ...previews] })
  }

  const removeFile = (index) => {
    const newFiles = uploadData.files.filter((_, i) => i !== index)
    setUploadData({ ...uploadData, files: newFiles })
  }

  const handleUpload = async (e) => {
    e.preventDefault()
    if (uploadData.files.length === 0) {
      toast.error('Selecciona al menos una imagen')
      return
    }

    setUploading(true)
    try {
      for (const fileData of uploadData.files) {
        // Convert file to base64 directly
        const base64 = await new Promise((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result)
          reader.onerror = reject
          reader.readAsDataURL(fileData.file)
        })
        
        await createImagen({
          nombre: fileData.name.replace(/\.[^/.]+$/, ''),
          marca_id: uploadData.marca_id || null,
          producto_id: uploadData.producto_id || null,
          tipo: uploadData.tipo,
          data_base64: base64 // Send as data URL (includes mime type)
        })
      }
      toast.success(`${uploadData.files.length} imagen(es) subida(s)`)
      setShowUploadModal(false)
      setUploadData({ files: [], marca_id: '', producto_id: '', tipo: 'original' })
    } catch (error) {
      toast.error('Error al subir imágenes')
      console.error(error)
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar esta imagen?')) return
    try {
      await deleteImagen(id)
      toast.success('Imagen eliminada')
    } catch (error) {
      toast.error('Error al eliminar')
    }
  }

  const handleConvertToSketch = async (imagen) => {
    setConvertingSketch({ ...convertingSketch, [imagen.id]: true })
    try {
      // Llamar al servicio de conversión
      const result = await window.electronAPI.convertToSketch(imagen.id)
      if (result.success) {
        toast.success('Boceto generado exitosamente')
        fetchImagenes() // Recargar para ver el nuevo boceto
      } else {
        // Si el backend no puede procesarlo, lo hacemos en el frontend
        await convertSketchFrontend(imagen)
      }
    } catch (error) {
      // Fallback: conversión en frontend usando canvas
      await convertSketchFrontend(imagen)
    } finally {
      setConvertingSketch({ ...convertingSketch, [imagen.id]: false })
    }
  }

  const convertSketchFrontend = async (imagen) => {
    // Crear canvas para procesar la imagen
    const img = new Image()
    img.crossOrigin = 'anonymous'
    
    return new Promise((resolve, reject) => {
      img.onload = async () => {
        try {
          const canvas = document.createElement('canvas')
          const ctx = canvas.getContext('2d')
          canvas.width = img.width
          canvas.height = img.height
          
          // Dibujar imagen original
          ctx.drawImage(img, 0, 0)
          
          // Obtener datos de imagen
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
          const data = imageData.data
          
          // Convertir a escala de grises
          for (let i = 0; i < data.length; i += 4) {
            const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
            data[i] = data[i + 1] = data[i + 2] = gray
          }
          
          // Aplicar detección de bordes simple (Sobel simplificado)
          const width = canvas.width
          const height = canvas.height
          const output = ctx.createImageData(width, height)
          const outData = output.data
          
          for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
              const idx = (y * width + x) * 4
              
              // Kernel Sobel X
              const gx = 
                -1 * data[((y-1) * width + (x-1)) * 4] +
                 1 * data[((y-1) * width + (x+1)) * 4] +
                -2 * data[(y * width + (x-1)) * 4] +
                 2 * data[(y * width + (x+1)) * 4] +
                -1 * data[((y+1) * width + (x-1)) * 4] +
                 1 * data[((y+1) * width + (x+1)) * 4]
              
              // Kernel Sobel Y
              const gy = 
                -1 * data[((y-1) * width + (x-1)) * 4] +
                -2 * data[((y-1) * width + x) * 4] +
                -1 * data[((y-1) * width + (x+1)) * 4] +
                 1 * data[((y+1) * width + (x-1)) * 4] +
                 2 * data[((y+1) * width + x) * 4] +
                 1 * data[((y+1) * width + (x+1)) * 4]
              
              const magnitude = Math.sqrt(gx * gx + gy * gy)
              const edge = magnitude > 50 ? 0 : 255 // Umbral para bordes
              
              outData[idx] = edge
              outData[idx + 1] = edge
              outData[idx + 2] = edge
              outData[idx + 3] = 255
            }
          }
          
          ctx.putImageData(output, 0, 0)
          
          // Convertir a blob y guardar
          canvas.toBlob(async (blob) => {
            const arrayBuffer = await blob.arrayBuffer()
            const buffer = Array.from(new Uint8Array(arrayBuffer))
            
            await createImagen({
              nombre: `${imagen.nombre}_boceto`,
              marca_id: imagen.marca_id,
              producto_id: imagen.producto_id,
              tipo: 'sketch',
              buffer,
              originalName: `${imagen.nombre}_sketch.png`
            })
            
            toast.success('Boceto generado')
            fetchImagenes()
            resolve()
          }, 'image/png')
        } catch (err) {
          toast.error('Error al convertir a boceto')
          reject(err)
        }
      }
      
      img.onerror = () => {
        toast.error('Error al cargar imagen')
        reject(new Error('Failed to load image'))
      }
      
      // Cargar imagen desde base64 o ruta
      if (imagen.data_base64) {
        if (imagen.data_base64.startsWith('data:')) {
          img.src = imagen.data_base64
        } else {
          img.src = `data:image/png;base64,${imagen.data_base64}`
        }
      } else if (imagen.ruta) {
        img.src = `file://${imagen.ruta}`
      }
    })
  }

  const openPreview = (imagen) => {
    setPreviewImage(imagen)
    setShowPreviewModal(true)
  }

  const getImageSrc = (imagen) => {
    if (imagen.data_base64) {
      // Check if it already has the data URI prefix
      if (imagen.data_base64.startsWith('data:')) {
        return imagen.data_base64
      }
      return `data:image/png;base64,${imagen.data_base64}`
    }
    if (imagen.ruta) {
      return `file://${imagen.ruta}`
    }
    return '/placeholder.png'
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Galería de Imágenes</h1>
          <p className="text-secondary-500">Imágenes de modelos y bocetos</p>
        </div>
        <button onClick={() => setShowUploadModal(true)} className="btn btn-primary">
          <Upload className="w-4 h-4" />
          Subir Imágenes
        </button>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative md:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />
              <input
                type="text"
                placeholder="Buscar imagen..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input pl-10"
              />
            </div>
            <select
              value={filterMarca}
              onChange={(e) => setFilterMarca(e.target.value)}
              className="input"
            >
              <option value="">Todas las marcas</option>
              {marcas.map(m => (
                <option key={m.id} value={m.id}>{m.nombre}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {loading ? (
          <div className="col-span-full text-center py-12">
            <div className="spinner text-primary-500 mx-auto"></div>
          </div>
        ) : filteredImagenes.length > 0 ? (
          filteredImagenes.map(imagen => (
            <div 
              key={imagen.id} 
              className="card overflow-hidden group"
            >
              <div className="aspect-square bg-secondary-100 relative overflow-hidden">
                <img
                  src={getImageSrc(imagen)}
                  alt={imagen.nombre}
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="%23999" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>'
                  }}
                />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button 
                    onClick={() => openPreview(imagen)}
                    className="p-2 bg-white rounded-lg hover:bg-secondary-100"
                  >
                    <Eye className="w-4 h-4 text-secondary-700" />
                  </button>
                  {imagen.tipo !== 'sketch' && (
                    <button 
                      onClick={() => handleConvertToSketch(imagen)}
                      disabled={convertingSketch[imagen.id]}
                      className="p-2 bg-white rounded-lg hover:bg-secondary-100 disabled:opacity-50"
                      title="Convertir a boceto"
                    >
                      {convertingSketch[imagen.id] ? (
                        <div className="w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Wand2 className="w-4 h-4 text-primary-500" />
                      )}
                    </button>
                  )}
                  <button 
                    onClick={() => handleDelete(imagen.id)}
                    className="p-2 bg-white rounded-lg hover:bg-secondary-100"
                  >
                    <Trash2 className="w-4 h-4 text-danger-500" />
                  </button>
                </div>
                {imagen.tipo === 'sketch' && (
                  <span className="absolute top-2 left-2 px-2 py-1 bg-primary-500 text-white text-xs rounded-lg">
                    Boceto
                  </span>
                )}
              </div>
              <div className="p-3">
                <p className="font-medium text-sm text-secondary-900 truncate">{imagen.nombre}</p>
                <p className="text-xs text-secondary-500">
                  {marcas.find(m => m.id === imagen.marca_id)?.nombre || 'Sin marca'}
                </p>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full empty-state py-12">
            <ImageIcon className="empty-state-icon" />
            <p className="empty-state-title">Sin imágenes</p>
            <p className="empty-state-description">Sube imágenes de tus modelos</p>
          </div>
        )}
      </div>

      {/* Modal de subida */}
      <Modal
        isOpen={showUploadModal}
        onClose={() => {
          setShowUploadModal(false)
          setUploadData({ files: [], marca_id: '', producto_id: '', tipo: 'original' })
        }}
        title="Subir Imágenes"
        size="lg"
      >
        <form onSubmit={handleUpload} className="space-y-4">
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-secondary-300 rounded-xl p-8 text-center cursor-pointer hover:border-primary-500 hover:bg-primary-50 transition-colors"
          >
            <Upload className="w-12 h-12 mx-auto text-secondary-400 mb-3" />
            <p className="text-secondary-600">Haz clic o arrastra imágenes aquí</p>
            <p className="text-sm text-secondary-400">PNG, JPG, BMP hasta 10MB</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>

          {uploadData.files.length > 0 && (
            <div className="grid grid-cols-4 gap-2">
              {uploadData.files.map((f, idx) => (
                <div key={idx} className="relative group">
                  <img 
                    src={f.preview} 
                    alt={f.name}
                    className="w-full aspect-square object-cover rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    className="absolute top-1 right-1 p-1 bg-danger-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">Marca (opcional)</label>
              <select
                value={uploadData.marca_id}
                onChange={(e) => setUploadData({ ...uploadData, marca_id: e.target.value })}
                className="input"
              >
                <option value="">Sin marca</option>
                {marcas.map(m => (
                  <option key={m.id} value={m.id}>{m.nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="input-label">Tipo</label>
              <select
                value={uploadData.tipo}
                onChange={(e) => setUploadData({ ...uploadData, tipo: e.target.value })}
                className="input"
              >
                <option value="original">Original</option>
                <option value="sketch">Boceto</option>
                <option value="logo">Logo</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button 
              type="button" 
              onClick={() => setShowUploadModal(false)} 
              className="btn btn-secondary"
            >
              Cancelar
            </button>
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={uploading || uploadData.files.length === 0}
            >
              {uploading ? (
                <>
                  <div className="spinner w-4 h-4 mr-2" />
                  Subiendo...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Subir {uploadData.files.length} imagen(es)
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal de vista previa */}
      <Modal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        title={previewImage?.nombre || 'Vista previa'}
        size="xl"
      >
        {previewImage && (
          <div className="space-y-4">
            <div className="bg-secondary-100 rounded-xl p-4 flex items-center justify-center min-h-[400px]">
              <img
                src={getImageSrc(previewImage)}
                alt={previewImage.nombre}
                className="max-w-full max-h-[500px] object-contain"
              />
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-secondary-500">Nombre:</span>
                <span className="ml-2 font-medium">{previewImage.nombre}</span>
              </div>
              <div>
                <span className="text-secondary-500">Tipo:</span>
                <span className="ml-2 font-medium capitalize">{previewImage.tipo}</span>
              </div>
              <div>
                <span className="text-secondary-500">Marca:</span>
                <span className="ml-2 font-medium">
                  {marcas.find(m => m.id === previewImage.marca_id)?.nombre || 'Sin marca'}
                </span>
              </div>
              <div>
                <span className="text-secondary-500">Hash:</span>
                <span className="ml-2 font-mono text-xs">{previewImage.hash?.slice(0, 16)}...</span>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              {previewImage.tipo !== 'sketch' && (
                <button 
                  onClick={() => {
                    handleConvertToSketch(previewImage)
                    setShowPreviewModal(false)
                  }}
                  className="btn btn-secondary"
                >
                  <Wand2 className="w-4 h-4" />
                  Convertir a Boceto
                </button>
              )}
              <button 
                onClick={() => setShowPreviewModal(false)}
                className="btn btn-primary"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default Imagenes
