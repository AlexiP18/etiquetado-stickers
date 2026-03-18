import React, { useState } from 'react'
import { Save, X, Image as ImageIcon } from 'lucide-react'
import ImageSelector from './ImageSelector'

const TALLAS = Array.from({ length: 23 }, (_, i) => i + 21) // 21-43

// Helper function to get image source from either ruta or data_base64
const getImageSrc = (img) => {
  if (!img) return null;
  if (img.data_base64) {
    const base64Data = img.data_base64;
    if (base64Data.startsWith('data:')) {
      return base64Data;
    }
    return `data:image/png;base64,${base64Data}`;
  }
  if (img.ruta) {
    return `file://${img.ruta}`;
  }
  return null;
};

function ProductoForm({ producto, marcas, colores, onSubmit, onCancel }) {
  const [showImageSelector, setShowImageSelector] = useState(false)
  const [formData, setFormData] = useState({
    codigo: producto?.codigo || '',
    color: producto?.color || '',
    marca_id: producto?.marca_id || '',
    capellada: producto?.capellada || 'CUERO',
    forro: producto?.forro || 'TEXTIL',
    suela: producto?.suela || 'CAUCHO',
    imagen_id: producto?.imagen_id || null,
    imagen: producto?.imagen || null,
    ...Object.fromEntries(TALLAS.map(t => [`talla_${t}`, producto?.[`talla_${t}`] || 0]))
  })

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleTallaChange = (talla, value) => {
    const num = parseInt(value) || 0
    setFormData(prev => ({ ...prev, [`talla_${talla}`]: Math.max(0, num) }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({
      ...formData,
      marca_id: formData.marca_id || null,
      imagen_id: formData.imagen_id || null
    })
  }

  const handleImageSelect = (imagen) => {
    setFormData(prev => ({
      ...prev,
      imagen_id: imagen.id,
      imagen: imagen
    }))
  }

  const totalPares = TALLAS.reduce((sum, t) => sum + (formData[`talla_${t}`] || 0), 0)

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Imagen del producto */}
      <div className="flex justify-center">
        <div 
          onClick={() => setShowImageSelector(true)}
          className="w-24 h-24 rounded-xl border-2 border-dashed border-secondary-300 hover:border-primary-500 cursor-pointer transition-colors overflow-hidden bg-secondary-50 flex items-center justify-center group"
        >
          {getImageSrc(formData.imagen) ? (
            <img
              src={getImageSrc(formData.imagen)}
              alt="Preview"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="text-center p-2">
              <ImageIcon className="w-6 h-6 mx-auto text-secondary-400 group-hover:text-primary-500 transition-colors" />
              <p className="text-xs text-secondary-500 mt-1">Imagen</p>
            </div>
          )}
        </div>
      </div>

      {/* Info básica */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="input-label">Código *</label>
          <input
            type="text"
            name="codigo"
            value={formData.codigo}
            onChange={handleChange}
            className="input"
            placeholder="MOD-001"
            required
          />
        </div>

        <div>
          <label className="input-label">Color</label>
          <select
            name="color"
            value={formData.color}
            onChange={handleChange}
            className="select"
          >
            <option value="">Seleccionar...</option>
            {colores.map(c => (
              <option key={c.id} value={c.nombre}>{c.nombre}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="input-label">Marca</label>
          <select
            name="marca_id"
            value={formData.marca_id}
            onChange={handleChange}
            className="select"
          >
            <option value="">Seleccionar...</option>
            {marcas.map(m => (
              <option key={m.id} value={m.id}>{m.nombre}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Materiales */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="input-label">Capellada</label>
          <select
            name="capellada"
            value={formData.capellada}
            onChange={handleChange}
            className="select"
          >
            <option value="CUERO">CUERO</option>
            <option value="SINTÉTICO">SINTÉTICO</option>
            <option value="TEXTIL">TEXTIL</option>
            <option value="LONA">LONA</option>
          </select>
        </div>

        <div>
          <label className="input-label">Forro</label>
          <select
            name="forro"
            value={formData.forro}
            onChange={handleChange}
            className="select"
          >
            <option value="TEXTIL">TEXTIL</option>
            <option value="CUERO">CUERO</option>
            <option value="SINTÉTICO">SINTÉTICO</option>
          </select>
        </div>

        <div>
          <label className="input-label">Suela</label>
          <select
            name="suela"
            value={formData.suela}
            onChange={handleChange}
            className="select"
          >
            <option value="CAUCHO">CAUCHO</option>
            <option value="PVC">PVC</option>
            <option value="EVA">EVA</option>
            <option value="TR">TR</option>
            <option value="CUERO">CUERO</option>
          </select>
        </div>
      </div>

      {/* Tallas */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="input-label mb-0">Cantidades por Talla</label>
          <span className="text-sm font-medium text-primary-600">
            Total: {totalPares} pares
          </span>
        </div>
        <div className="grid grid-cols-6 md:grid-cols-12 gap-2">
          {TALLAS.map(talla => (
            <div key={talla} className="text-center">
              <label className="text-xs text-secondary-500 block mb-1">{talla}</label>
              <input
                type="number"
                min="0"
                value={formData[`talla_${talla}`] || 0}
                onChange={(e) => handleTallaChange(talla, e.target.value)}
                className="input text-center p-2 text-sm"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Botones */}
      <div className="flex justify-end gap-3 pt-4 border-t border-secondary-200">
        <button type="button" onClick={onCancel} className="btn btn-secondary">
          <X className="w-4 h-4" />
          Cancelar
        </button>
        <button type="submit" className="btn btn-primary">
          <Save className="w-4 h-4" />
          {producto ? 'Actualizar' : 'Agregar'}
        </button>
      </div>

      {/* Image Selector Modal */}
      <ImageSelector
        isOpen={showImageSelector}
        onClose={() => setShowImageSelector(false)}
        onSelect={handleImageSelect}
        currentImage={formData.imagen}
      />
    </form>
  )
}

export default ProductoForm
