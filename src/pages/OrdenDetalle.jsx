import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { 
  ArrowLeft, Save, Trash2, Plus, Edit, FileText, Eye, 
  Download, Printer, Image as ImageIcon
} from 'lucide-react'
import { useOrdenesStore, useProductosStore, useMarcasStore, useColoresStore } from '../stores'
import toast from 'react-hot-toast'
import Modal from '../components/Modal'
import ProductoForm from '../components/ProductoForm'
import TablaProductos from '../components/TablaProductos'
import PDFPreviewModal from '../components/PDFPreviewModal'

function OrdenDetalle() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { ordenActual, fetchOrdenById, updateOrden, loading } = useOrdenesStore()
  const { productos, fetchProductosByOrden, createProducto, updateProducto, deleteProducto } = useProductosStore()
  const { marcas, fetchMarcas } = useMarcasStore()
  const { colores, fetchColores } = useColoresStore()
  
  const [showProductoModal, setShowProductoModal] = useState(false)
  const [productoEdit, setProductoEdit] = useState(null)
  const [showPDFPreview, setShowPDFPreview] = useState(false)
  const [tipoEtiqueta, setTipoEtiqueta] = useState('caja')

  useEffect(() => {
    if (id) {
      fetchOrdenById(id)
      fetchProductosByOrden(id)
      fetchMarcas()
      fetchColores()
    }
  }, [id])

  const handleUpdateEstado = async (nuevoEstado) => {
    try {
      await updateOrden(id, { ...ordenActual, estado: nuevoEstado })
      toast.success('Estado actualizado')
    } catch (error) {
      toast.error('Error al actualizar')
    }
  }

  const handleSaveProducto = async (data) => {
    try {
      if (productoEdit) {
        await updateProducto(productoEdit.id, data)
        toast.success('Producto actualizado')
      } else {
        await createProducto({ ...data, orden_id: parseInt(id) })
        toast.success('Producto agregado')
      }
      setShowProductoModal(false)
      setProductoEdit(null)
      fetchProductosByOrden(id)
    } catch (error) {
      toast.error('Error al guardar')
    }
  }

  const handleDeleteProducto = async (productoId) => {
    if (!confirm('¿Eliminar este producto?')) return
    try {
      await deleteProducto(productoId)
      toast.success('Producto eliminado')
      fetchProductosByOrden(id)
    } catch (error) {
      toast.error('Error al eliminar')
    }
  }

  const handleShowPreview = () => {
    if (productos.length === 0) {
      toast.error('Agrega productos primero')
      return
    }
    setShowPDFPreview(true)
  }

  const totalPares = productos.reduce((sum, p) => sum + (p.total_pares || 0), 0)

  if (loading || !ordenActual) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner text-primary-500"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/ordenes')} className="btn btn-ghost btn-icon">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-secondary-900">
              Orden #{ordenActual.numero_orden}
            </h1>
            <p className="text-secondary-500">
              {ordenActual.cliente_nombre || 'Sin cliente asignado'}
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          <select
            value={ordenActual.estado}
            onChange={(e) => handleUpdateEstado(e.target.value)}
            className="select w-40"
          >
            <option value="pendiente">Pendiente</option>
            <option value="en_proceso">En Proceso</option>
            <option value="completada">Completada</option>
            <option value="cancelada">Cancelada</option>
          </select>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <p className="text-sm text-secondary-500">Total Productos</p>
          <p className="text-2xl font-bold">{productos.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-secondary-500">Total Pares</p>
          <p className="text-2xl font-bold">{totalPares}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-secondary-500">Fecha Creación</p>
          <p className="text-lg font-medium">
            {new Date(ordenActual.fecha_creacion).toLocaleDateString()}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-secondary-500">Fecha Entrega</p>
          <p className="text-lg font-medium">
            {ordenActual.fecha_entrega 
              ? new Date(ordenActual.fecha_entrega).toLocaleDateString()
              : 'No definida'}
          </p>
        </div>
      </div>

      {/* Acciones y Tipo de Etiqueta */}
      <div className="card">
        <div className="card-body flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-secondary-600">Tipo de Etiqueta:</span>
            <div className="tabs">
              <button 
                className={`tab ${tipoEtiqueta === 'caja' ? 'active' : ''}`}
                onClick={() => setTipoEtiqueta('caja')}
              >
                Caja
              </button>
              <button 
                className={`tab ${tipoEtiqueta === 'etiquetado' ? 'active' : ''}`}
                onClick={() => setTipoEtiqueta('etiquetado')}
              >
                Interior
              </button>
            </div>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={() => {
                setProductoEdit(null)
                setShowProductoModal(true)
              }}
              className="btn btn-secondary"
            >
              <Plus className="w-4 h-4" />
              Agregar Producto
            </button>
            <button onClick={handleShowPreview} className="btn btn-secondary">
              <Eye className="w-4 h-4" />
              Vista Previa
            </button>
            <button onClick={handleShowPreview} className="btn btn-primary">
              <Printer className="w-4 h-4" />
              Generar PDF
            </button>
          </div>
        </div>
      </div>

      {/* Tabla de Productos */}
      <div className="card">
        <div className="card-header">
          <h3 className="font-semibold">Productos de la Orden</h3>
        </div>
        <TablaProductos 
          productos={productos}
          onEdit={(producto) => {
            setProductoEdit(producto)
            setShowProductoModal(true)
          }}
          onDelete={handleDeleteProducto}
        />
      </div>

      {/* Modal Producto */}
      <Modal
        isOpen={showProductoModal}
        onClose={() => {
          setShowProductoModal(false)
          setProductoEdit(null)
        }}
        title={productoEdit ? 'Editar Producto' : 'Agregar Producto'}
        size="lg"
      >
        <ProductoForm
          producto={productoEdit}
          marcas={marcas}
          colores={colores}
          onSubmit={handleSaveProducto}
          onCancel={() => {
            setShowProductoModal(false)
            setProductoEdit(null)
          }}
        />
      </Modal>

      {/* Modal Vista Previa PDF */}
      <PDFPreviewModal
        isOpen={showPDFPreview}
        onClose={() => setShowPDFPreview(false)}
        productos={productos}
        tipoEtiqueta={tipoEtiqueta}
      />
    </div>
  )
}

export default OrdenDetalle
