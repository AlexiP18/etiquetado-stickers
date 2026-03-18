import React, { useEffect, useState } from 'react'
import { Plus, Edit, Trash2, Search, Palette } from 'lucide-react'
import { useColoresStore } from '../stores'
import toast from 'react-hot-toast'
import Modal from '../components/Modal'

function Colores() {
  const { colores, fetchColores, createColor, updateColor, deleteColor, loading } = useColoresStore()
  const [searchTerm, setSearchTerm] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [colorEdit, setColorEdit] = useState(null)
  const [formData, setFormData] = useState({ nombre: '', hex_code: '#000000' })

  useEffect(() => {
    fetchColores()
  }, [])

  const filteredColores = colores.filter(c =>
    c.nombre?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleOpenModal = (color = null) => {
    if (color) {
      setColorEdit(color)
      setFormData({ ...color })
    } else {
      setColorEdit(null)
      setFormData({ nombre: '', hex_code: '#000000' })
    }
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (colorEdit) {
        await updateColor(colorEdit.id, formData)
        toast.success('Color actualizado')
      } else {
        await createColor(formData)
        toast.success('Color creado')
      }
      setShowModal(false)
    } catch (error) {
      toast.error('Error al guardar')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar este color?')) return
    try {
      await deleteColor(id)
      toast.success('Color eliminado')
    } catch (error) {
      toast.error('Error al eliminar')
    }
  }

  // Función para determinar si el texto debe ser claro u oscuro
  const getTextColor = (hex) => {
    const r = parseInt(hex.slice(1, 3), 16)
    const g = parseInt(hex.slice(3, 5), 16)
    const b = parseInt(hex.slice(5, 7), 16)
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
    return luminance > 0.5 ? '#000000' : '#ffffff'
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Paleta de Colores</h1>
          <p className="text-secondary-500">Colores disponibles para los productos</p>
        </div>
        <button onClick={() => handleOpenModal()} className="btn btn-primary">
          <Plus className="w-4 h-4" />
          Nuevo Color
        </button>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />
            <input
              type="text"
              placeholder="Buscar color..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {loading ? (
          <div className="col-span-full text-center py-12">
            <div className="spinner text-primary-500 mx-auto"></div>
          </div>
        ) : filteredColores.length > 0 ? (
          filteredColores.map(color => (
            <div 
              key={color.id} 
              className="card overflow-hidden hover:shadow-lg transition-shadow cursor-pointer group"
              onClick={() => handleOpenModal(color)}
            >
              <div 
                className="h-24 flex items-center justify-center relative"
                style={{ backgroundColor: color.hex_code }}
              >
                <span 
                  className="font-bold text-sm"
                  style={{ color: getTextColor(color.hex_code) }}
                >
                  {color.nombre}
                </span>
                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDelete(color.id)
                    }}
                    className="p-1.5 bg-white/90 rounded-lg hover:bg-white"
                  >
                    <Trash2 className="w-3 h-3 text-danger-500" />
                  </button>
                </div>
              </div>
              <div className="p-3 text-center">
                <span className="text-xs text-secondary-500 font-mono">{color.hex_code}</span>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full empty-state py-12">
            <Palette className="empty-state-icon" />
            <p className="empty-state-title">Sin colores</p>
            <p className="empty-state-description">Agrega colores a tu paleta</p>
          </div>
        )}
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={colorEdit ? 'Editar Color' : 'Nuevo Color'}
        size="sm"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="input-label">Nombre del color *</label>
            <input
              type="text"
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value.toUpperCase() })}
              className="input"
              placeholder="NEGRO, BLANCO, ROJO..."
              required
            />
          </div>
          <div>
            <label className="input-label">Código HEX</label>
            <div className="flex gap-3 items-center">
              <input
                type="color"
                value={formData.hex_code}
                onChange={(e) => setFormData({ ...formData, hex_code: e.target.value })}
                className="w-16 h-16 rounded-xl cursor-pointer border-2 border-secondary-200"
              />
              <div className="flex-1">
                <input
                  type="text"
                  value={formData.hex_code}
                  onChange={(e) => setFormData({ ...formData, hex_code: e.target.value })}
                  className="input font-mono"
                  placeholder="#000000"
                />
              </div>
            </div>
          </div>
          <div 
            className="h-20 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: formData.hex_code }}
          >
            <span 
              className="font-bold"
              style={{ color: getTextColor(formData.hex_code) }}
            >
              {formData.nombre || 'Vista previa'}
            </span>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary">
              {colorEdit ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default Colores
