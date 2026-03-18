import React, { useState } from 'react'
import { Save, X } from 'lucide-react'

function OrdenForm({ orden, clientes, onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    numero_orden: orden?.numero_orden || `ORD-${Date.now()}`,
    cliente_id: orden?.cliente_id || '',
    fecha_entrega: orden?.fecha_entrega || '',
    estado: orden?.estado || 'pendiente',
    notas: orden?.notas || ''
  })

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({
      ...formData,
      cliente_id: formData.cliente_id || null
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="input-label">Número de Orden *</label>
          <input
            type="text"
            name="numero_orden"
            value={formData.numero_orden}
            onChange={handleChange}
            className="input"
            required
          />
        </div>

        <div>
          <label className="input-label">Cliente</label>
          <select
            name="cliente_id"
            value={formData.cliente_id}
            onChange={handleChange}
            className="select"
          >
            <option value="">Seleccionar cliente...</option>
            {clientes.map(cliente => (
              <option key={cliente.id} value={cliente.id}>
                {cliente.nombre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="input-label">Fecha de Entrega</label>
          <input
            type="date"
            name="fecha_entrega"
            value={formData.fecha_entrega}
            onChange={handleChange}
            className="input"
          />
        </div>

        <div>
          <label className="input-label">Estado</label>
          <select
            name="estado"
            value={formData.estado}
            onChange={handleChange}
            className="select"
          >
            <option value="pendiente">Pendiente</option>
            <option value="en_proceso">En Proceso</option>
            <option value="completada">Completada</option>
            <option value="cancelada">Cancelada</option>
          </select>
        </div>
      </div>

      <div>
        <label className="input-label">Notas</label>
        <textarea
          name="notas"
          value={formData.notas}
          onChange={handleChange}
          rows={3}
          className="input resize-none"
          placeholder="Notas adicionales sobre la orden..."
        />
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t border-secondary-200">
        <button type="button" onClick={onCancel} className="btn btn-secondary">
          <X className="w-4 h-4" />
          Cancelar
        </button>
        <button type="submit" className="btn btn-primary">
          <Save className="w-4 h-4" />
          {orden ? 'Actualizar' : 'Crear Orden'}
        </button>
      </div>
    </form>
  )
}

export default OrdenForm
