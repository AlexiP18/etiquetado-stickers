import React, { useEffect, useState, useRef } from 'react'
import { Plus, Edit, Trash2, Search, Layout, Copy, Eye, Upload, X, Image as ImageIcon } from 'lucide-react'
import { usePlantillasStore } from '../stores'
import toast from 'react-hot-toast'
import Modal from '../components/Modal'
import { useNavigate } from 'react-router-dom'

function Plantillas() {
  const navigate = useNavigate()
  const { plantillas, fetchPlantillas, createPlantilla, updatePlantilla, deletePlantilla, loading } = usePlantillasStore()
  const [searchTerm, setSearchTerm] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [plantillaEdit, setPlantillaEdit] = useState(null)
  const fileInputRef = useRef(null)
  const [formData, setFormData] = useState({
    nombre: '',
    tipo: 'caja',
    ancho_mm: 100,
    alto_mm: 60,
    imagen_fondo: null,
    elementos: []
  })

  useEffect(() => {
    fetchPlantillas()
  }, [])

  const filteredPlantillas = plantillas.filter(p =>
    p.nombre?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleOpenModal = (plantilla = null) => {
    if (plantilla) {
      setPlantillaEdit(plantilla)
      setFormData({
        nombre: plantilla.nombre,
        tipo: plantilla.tipo,
        ancho_mm: plantilla.ancho_mm,
        alto_mm: plantilla.alto_mm,
        imagen_fondo: plantilla.imagen_fondo || null,
        elementos: plantilla.elementos || []
      })
    } else {
      setPlantillaEdit(null)
      setFormData({
        nombre: '',
        tipo: 'caja',
        ancho_mm: 100,
        alto_mm: 60,
        imagen_fondo: null,
        elementos: []
      })
    }
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (plantillaEdit) {
        await updatePlantilla(plantillaEdit.id, formData)
        toast.success('Plantilla actualizada')
      } else {
        await createPlantilla(formData)
        toast.success('Plantilla creada')
      }
      setShowModal(false)
    } catch (error) {
      toast.error('Error al guardar')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar esta plantilla?')) return
    try {
      await deletePlantilla(id)
      toast.success('Plantilla eliminada')
    } catch (error) {
      toast.error('Error al eliminar')
    }
  }

  const handleDuplicate = async (plantilla) => {
    try {
      await createPlantilla({
        ...plantilla,
        nombre: `${plantilla.nombre} (copia)`,
        id: undefined
      })
      toast.success('Plantilla duplicada')
    } catch (error) {
      toast.error('Error al duplicar')
    }
  }

  // Manejar subida de imagen de fondo
  const handleImageUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error('Solo se permiten imágenes')
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      const base64 = event.target.result
      
      // Obtener dimensiones de la imagen
      const img = new Image()
      img.onload = () => {
        // Calcular dimensiones en mm (asumiendo 96 DPI, 1 inch = 25.4mm)
        // Para etiquetas, usamos una escala más práctica
        const dpi = 96
        const ancho_mm = Math.round((img.width / dpi) * 25.4)
        const alto_mm = Math.round((img.height / dpi) * 25.4)
        
        setFormData(prev => ({
          ...prev,
          imagen_fondo: base64,
          ancho_mm: ancho_mm || prev.ancho_mm,
          alto_mm: alto_mm || prev.alto_mm
        }))
        toast.success('Imagen cargada')
      }
      img.src = base64
    }
    reader.readAsDataURL(file)
  }

  const removeImagenFondo = () => {
    setFormData(prev => ({ ...prev, imagen_fondo: null }))
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleEditInCanvas = (plantilla) => {
    navigate(`/editor-etiquetas/${plantilla.id}`)
  }

  // Renderizar miniatura de la plantilla
  const renderThumbnail = (plantilla) => {
    const scale = 1.5
    const width = plantilla.ancho_mm * scale
    const height = plantilla.alto_mm * scale
    
    // Si tiene imagen de fondo, mostrarla
    if (plantilla.imagen_fondo) {
      return (
        <div className="w-full h-32 bg-white flex items-center justify-center overflow-hidden rounded">
          <img 
            src={plantilla.imagen_fondo} 
            alt={plantilla.nombre}
            className="max-w-full max-h-full object-contain"
          />
        </div>
      )
    }
    
    return (
      <svg 
        viewBox={`0 0 ${plantilla.ancho_mm} ${plantilla.alto_mm}`}
        className="w-full h-32 bg-white"
        style={{ maxWidth: `${width}px` }}
      >
        <rect 
          x="0" y="0" 
          width={plantilla.ancho_mm} 
          height={plantilla.alto_mm} 
          fill="white" 
          stroke="#e5e7eb" 
          strokeWidth="1"
        />
        {(plantilla.elementos || []).map((elem, idx) => {
          if (elem.tipo === 'texto') {
            return (
              <text
                key={idx}
                x={elem.x}
                y={elem.y + (elem.fontSize || 12)}
                fontSize={elem.fontSize || 12}
                fontWeight={elem.fontWeight || 'normal'}
                fill={elem.color || '#000'}
              >
                {elem.contenido || elem.placeholder}
              </text>
            )
          }
          if (elem.tipo === 'imagen') {
            return (
              <rect
                key={idx}
                x={elem.x}
                y={elem.y}
                width={elem.width || 20}
                height={elem.height || 20}
                fill="#f3f4f6"
                stroke="#d1d5db"
              />
            )
          }
          if (elem.tipo === 'linea') {
            return (
              <line
                key={idx}
                x1={elem.x1}
                y1={elem.y1}
                x2={elem.x2}
                y2={elem.y2}
                stroke={elem.color || '#000'}
                strokeWidth={elem.strokeWidth || 1}
              />
            )
          }
          if (elem.tipo === 'rectangulo') {
            return (
              <rect
                key={idx}
                x={elem.x}
                y={elem.y}
                width={elem.width}
                height={elem.height}
                fill={elem.fill || 'transparent'}
                stroke={elem.stroke || '#000'}
                strokeWidth={elem.strokeWidth || 1}
              />
            )
          }
          return null
        })}
      </svg>
    )
  }

  const plantillasPorTipo = {
    caja: filteredPlantillas.filter(p => p.tipo === 'caja'),
    material: filteredPlantillas.filter(p => p.tipo === 'material'),
    otro: filteredPlantillas.filter(p => !['caja', 'material'].includes(p.tipo))
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Plantillas de Etiquetas</h1>
          <p className="text-secondary-500">Diseños predefinidos para etiquetas</p>
        </div>
        <button onClick={() => handleOpenModal()} className="btn btn-primary">
          <Plus className="w-4 h-4" />
          Nueva Plantilla
        </button>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />
            <input
              type="text"
              placeholder="Buscar plantilla..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="spinner text-primary-500 mx-auto"></div>
        </div>
      ) : (
        <>
          {/* Plantillas de Caja */}
          {plantillasPorTipo.caja.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-secondary-700 flex items-center gap-2">
                <Layout className="w-5 h-5" />
                Etiquetas de Caja
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {plantillasPorTipo.caja.map(plantilla => (
                  <PlantillaCard 
                    key={plantilla.id}
                    plantilla={plantilla}
                    onEdit={() => handleOpenModal(plantilla)}
                    onDelete={() => handleDelete(plantilla.id)}
                    onDuplicate={() => handleDuplicate(plantilla)}
                    onEditCanvas={() => handleEditInCanvas(plantilla)}
                    renderThumbnail={renderThumbnail}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Plantillas de Material */}
          {plantillasPorTipo.material.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-secondary-700 flex items-center gap-2">
                <Layout className="w-5 h-5" />
                Etiquetas de Material
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {plantillasPorTipo.material.map(plantilla => (
                  <PlantillaCard 
                    key={plantilla.id}
                    plantilla={plantilla}
                    onEdit={() => handleOpenModal(plantilla)}
                    onDelete={() => handleDelete(plantilla.id)}
                    onDuplicate={() => handleDuplicate(plantilla)}
                    onEditCanvas={() => handleEditInCanvas(plantilla)}
                    renderThumbnail={renderThumbnail}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Otras */}
          {plantillasPorTipo.otro.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-secondary-700">Otras Plantillas</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {plantillasPorTipo.otro.map(plantilla => (
                  <PlantillaCard 
                    key={plantilla.id}
                    plantilla={plantilla}
                    onEdit={() => handleOpenModal(plantilla)}
                    onDelete={() => handleDelete(plantilla.id)}
                    onDuplicate={() => handleDuplicate(plantilla)}
                    onEditCanvas={() => handleEditInCanvas(plantilla)}
                    renderThumbnail={renderThumbnail}
                  />
                ))}
              </div>
            </div>
          )}

          {filteredPlantillas.length === 0 && (
            <div className="empty-state py-12">
              <Layout className="empty-state-icon" />
              <p className="empty-state-title">Sin plantillas</p>
              <p className="empty-state-description">Crea tu primera plantilla de etiqueta</p>
            </div>
          )}
        </>
      )}

      {/* Modal de creación/edición */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={plantillaEdit ? 'Editar Plantilla' : 'Nueva Plantilla'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="input-label">Nombre *</label>
            <input
              type="text"
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              className="input"
              placeholder="Etiqueta caja estándar"
              required
            />
          </div>

          <div>
            <label className="input-label">Tipo</label>
            <select
              value={formData.tipo}
              onChange={(e) => setFormData({ ...formData, tipo: e.target.value })}
              className="input"
            >
              <option value="caja">Etiqueta de Caja</option>
              <option value="material">Etiqueta de Material</option>
              <option value="otro">Otro</option>
            </select>
          </div>

          {/* Sección de imagen de fondo */}
          <div className="border border-dashed border-secondary-300 rounded-xl p-4">
            <label className="input-label mb-2">Imagen de Fondo (opcional)</label>
            <p className="text-xs text-secondary-500 mb-3">
              Sube una imagen PNG/JPG como base de la plantilla. Solo podrás agregar variables sobre ella.
            </p>
            
            {formData.imagen_fondo ? (
              <div className="relative">
                <img 
                  src={formData.imagen_fondo} 
                  alt="Fondo de plantilla"
                  className="w-full max-h-48 object-contain bg-secondary-100 rounded-lg"
                />
                <button
                  type="button"
                  onClick={removeImagenFondo}
                  className="absolute top-2 right-2 p-1.5 bg-danger-500 text-white rounded-full hover:bg-danger-600 transition-colors"
                  title="Eliminar imagen"
                >
                  <X className="w-4 h-4" />
                </button>
                <p className="text-xs text-secondary-500 mt-2 text-center">
                  Dimensiones detectadas: {formData.ancho_mm} × {formData.alto_mm} mm
                </p>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center py-8 cursor-pointer hover:bg-secondary-50 rounded-lg transition-colors"
              >
                <Upload className="w-10 h-10 text-secondary-400 mb-2" />
                <span className="text-sm text-secondary-600">Haz clic para subir imagen</span>
                <span className="text-xs text-secondary-400">PNG, JPG hasta 5MB</span>
              </div>
            )}
            
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg"
              onChange={handleImageUpload}
              className="hidden"
            />
          </div>

          {/* Dimensiones manuales (solo si no hay imagen de fondo) */}
          {!formData.imagen_fondo && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="input-label">Ancho (mm)</label>
                <input
                  type="number"
                  value={formData.ancho_mm}
                  onChange={(e) => setFormData({ ...formData, ancho_mm: parseInt(e.target.value) || 0 })}
                  className="input"
                  min="10"
                  max="500"
                />
              </div>
              <div>
                <label className="input-label">Alto (mm)</label>
                <input
                  type="number"
                  value={formData.alto_mm}
                  onChange={(e) => setFormData({ ...formData, alto_mm: parseInt(e.target.value) || 0 })}
                  className="input"
                  min="10"
                  max="500"
                />
              </div>
            </div>
          )}

          <div className="p-4 bg-secondary-50 rounded-xl">
            <p className="text-sm text-secondary-600 text-center">
              Vista previa: {formData.ancho_mm} × {formData.alto_mm} mm
            </p>
            <div 
              className="mt-2 mx-auto bg-white border border-secondary-300 shadow-inner overflow-hidden flex items-center justify-center"
              style={{
                width: `${Math.min(formData.ancho_mm * 1.5, 250)}px`,
                height: `${Math.min(formData.alto_mm * 1.5, 180)}px`
              }}
            >
              {formData.imagen_fondo && (
                <img 
                  src={formData.imagen_fondo} 
                  alt="Preview"
                  className="max-w-full max-h-full object-contain"
                />
              )}
            </div>
          </div>

          <p className="text-sm text-secondary-500">
            💡 {formData.imagen_fondo 
              ? 'Con imagen de fondo, el editor solo permitirá agregar variables dinámicas sobre la imagen.' 
              : 'Sin imagen de fondo, podrás diseñar libremente la plantilla en el editor.'}
          </p>

          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary">
              {plantillaEdit ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

// Componente de tarjeta de plantilla
function PlantillaCard({ plantilla, onEdit, onDelete, onDuplicate, onEditCanvas, renderThumbnail }) {
  return (
    <div className="card overflow-hidden group">
      <div className="p-4 bg-secondary-50 flex items-center justify-center">
        {renderThumbnail(plantilla)}
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-secondary-900">{plantilla.nombre}</h3>
        <p className="text-sm text-secondary-500">
          {plantilla.ancho_mm} × {plantilla.alto_mm} mm
        </p>
        <div className="flex gap-2 mt-3">
          <button 
            onClick={onEditCanvas}
            className="btn btn-primary btn-sm flex-1"
          >
            <Edit className="w-3 h-3" />
            Editar
          </button>
          <button 
            onClick={onDuplicate}
            className="btn btn-secondary btn-sm"
            title="Duplicar"
          >
            <Copy className="w-3 h-3" />
          </button>
          <button 
            onClick={onDelete}
            className="btn btn-secondary btn-sm text-danger-500"
            title="Eliminar"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  )
}

export default Plantillas
