import React, { useEffect, useState } from 'react'
import { Plus, Edit, Trash2, Search, User, Phone, Mail, MapPin } from 'lucide-react'
import { useClientesStore } from '../stores'
import toast from 'react-hot-toast'
import Modal from '../components/Modal'

function Clientes() {
  const { clientes, fetchClientes, createCliente, updateCliente, deleteCliente, loading } = useClientesStore()
  const [searchTerm, setSearchTerm] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [clienteEdit, setClienteEdit] = useState(null)
  const [formData, setFormData] = useState({
    nombre: '', telefono: '', direccion: '', email: '', notas: ''
  })

  useEffect(() => {
    fetchClientes()
  }, [])

  const filteredClientes = clientes.filter(c =>
    c.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.telefono?.includes(searchTerm)
  )

  const handleOpenModal = (cliente = null) => {
    if (cliente) {
      setClienteEdit(cliente)
      setFormData({ ...cliente })
    } else {
      setClienteEdit(null)
      setFormData({ nombre: '', telefono: '', direccion: '', email: '', notas: '' })
    }
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (clienteEdit) {
        await updateCliente(clienteEdit.id, formData)
        toast.success('Cliente actualizado')
      } else {
        await createCliente(formData)
        toast.success('Cliente creado')
      }
      setShowModal(false)
    } catch (error) {
      toast.error('Error al guardar')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar este cliente?')) return
    try {
      await deleteCliente(id)
      toast.success('Cliente eliminado')
    } catch (error) {
      toast.error('Error al eliminar')
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Clientes</h1>
          <p className="text-secondary-500">Gestiona tu base de clientes</p>
        </div>
        <button onClick={() => handleOpenModal()} className="btn btn-primary">
          <Plus className="w-4 h-4" />
          Nuevo Cliente
        </button>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />
            <input
              type="text"
              placeholder="Buscar cliente..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full text-center py-12">
            <div className="spinner text-primary-500 mx-auto"></div>
          </div>
        ) : filteredClientes.length > 0 ? (
          filteredClientes.map(cliente => (
            <div key={cliente.id} className="card hover:shadow-lg transition-shadow">
              <div className="card-body">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                      <User className="w-5 h-5 text-primary-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-secondary-900">{cliente.nombre}</h3>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => handleOpenModal(cliente)} className="btn btn-ghost btn-icon">
                      <Edit className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(cliente.id)} className="btn btn-ghost btn-icon text-danger-500">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-4 space-y-2 text-sm text-secondary-600">
                  {cliente.telefono && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4" />
                      {cliente.telefono}
                    </div>
                  )}
                  {cliente.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4" />
                      {cliente.email}
                    </div>
                  )}
                  {cliente.direccion && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      {cliente.direccion}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full empty-state py-12">
            <User className="empty-state-icon" />
            <p className="empty-state-title">Sin clientes</p>
            <p className="empty-state-description">Agrega tu primer cliente</p>
          </div>
        )}
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={clienteEdit ? 'Editar Cliente' : 'Nuevo Cliente'}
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
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">Teléfono</label>
              <input
                type="tel"
                value={formData.telefono}
                onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="input-label">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input"
              />
            </div>
          </div>
          <div>
            <label className="input-label">Dirección</label>
            <input
              type="text"
              value={formData.direccion}
              onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
              className="input"
            />
          </div>
          <div>
            <label className="input-label">Notas</label>
            <textarea
              value={formData.notas}
              onChange={(e) => setFormData({ ...formData, notas: e.target.value })}
              className="input resize-none"
              rows={2}
            />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary">
              {clienteEdit ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default Clientes
