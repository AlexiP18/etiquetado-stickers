import React, { useEffect, useState } from 'react'
import { Plus, Edit, Trash2, Search, Building2 } from 'lucide-react'
import { useMarcasStore } from '../stores'
import toast from 'react-hot-toast'
import Modal from '../components/Modal'

function Marcas() {
  const { marcas, fetchMarcas, createMarca, updateMarca, deleteMarca, loading } = useMarcasStore()
  const [searchTerm, setSearchTerm] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [marcaEdit, setMarcaEdit] = useState(null)
  const [formData, setFormData] = useState({
    nombre: '', color_header: '#1a1a2e', logo_path: ''
  })

  useEffect(() => {
    fetchMarcas()
  }, [])

  const filteredMarcas = marcas.filter(m =>
    m.nombre?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleOpenModal = (marca = null) => {
    if (marca) {
      setMarcaEdit(marca)
      setFormData({ ...marca })
    } else {
      setMarcaEdit(null)
      setFormData({ nombre: '', color_header: '#1a1a2e', logo_path: '' })
    }
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (marcaEdit) {
        await updateMarca(marcaEdit.id, formData)
        toast.success('Marca actualizada')
      } else {
        await createMarca(formData)
        toast.success('Marca creada')
      }
      setShowModal(false)
    } catch (error) {
      toast.error('Error al guardar')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar esta marca?')) return
    try {
      await deleteMarca(id)
      toast.success('Marca eliminada')
    } catch (error) {
      toast.error('Error al eliminar')
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Marcas</h1>
          <p className="text-secondary-500">Gestiona las marcas de calzado</p>
        </div>
        <button onClick={() => handleOpenModal()} className="btn btn-primary">
          <Plus className="w-4 h-4" />
          Nueva Marca
        </button>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />
            <input
              type="text"
              placeholder="Buscar marca..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? (
          <div className="col-span-full text-center py-12">
            <div className="spinner text-primary-500 mx-auto"></div>
          </div>
        ) : filteredMarcas.length > 0 ? (
          filteredMarcas.map(marca => (
            <div key={marca.id} className="card hover:shadow-lg transition-shadow overflow-hidden">
              <div 
                className="h-16 flex items-center justify-center"
                style={{ backgroundColor: marca.color_header || '#1a1a2e' }}
              >
                <span className="text-white font-bold text-lg">{marca.nombre}</span>
              </div>
              <div className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-6 h-6 rounded-full border-2 border-white shadow"
                    style={{ backgroundColor: marca.color_header }}
                  />
                  <span className="text-xs text-secondary-500">{marca.color_header}</span>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => handleOpenModal(marca)} className="btn btn-ghost btn-icon">
                    <Edit className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(marca.id)} className="btn btn-ghost btn-icon text-danger-500">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full empty-state py-12">
            <Building2 className="empty-state-icon" />
            <p className="empty-state-title">Sin marcas</p>
            <p className="empty-state-description">Agrega tu primera marca</p>
          </div>
        )}
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={marcaEdit ? 'Editar Marca' : 'Nueva Marca'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="input-label">Nombre *</label>
            <input
              type="text"
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              className="input"
              required
            />
          </div>
          <div>
            <label className="input-label">Color del Header</label>
            <div className="flex gap-3 items-center">
              <input
                type="color"
                value={formData.color_header}
                onChange={(e) => setFormData({ ...formData, color_header: e.target.value })}
                className="w-12 h-12 rounded-lg cursor-pointer border-0"
              />
              <input
                type="text"
                value={formData.color_header}
                onChange={(e) => setFormData({ ...formData, color_header: e.target.value })}
                className="input flex-1"
                placeholder="#1a1a2e"
              />
            </div>
          </div>
          <div 
            className="h-16 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: formData.color_header }}
          >
            <span className="text-white font-bold">{formData.nombre || 'Vista previa'}</span>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary">
              {marcaEdit ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default Marcas
