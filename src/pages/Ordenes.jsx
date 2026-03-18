import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  Edit, 
  Trash2, 
  Eye,
  FileSpreadsheet,
  Download,
  Upload,
  Calendar,
  User,
  Printer,
  Copy
} from 'lucide-react'
import { useOrdenesStore, useClientesStore } from '../stores'
import toast from 'react-hot-toast'
import Modal from '../components/Modal'
import OrdenForm from '../components/OrdenForm'
import GeneracionMasivaModal from '../components/GeneracionMasivaModal'
import { HoverPreview, OrdenPreviewCard } from '../components/HoverPreview'

function Ordenes() {
  const navigate = useNavigate()
  const { ordenes, fetchOrdenes, createOrden, deleteOrden, loading } = useOrdenesStore()
  const { clientes, fetchClientes } = useClientesStore()
  const [searchTerm, setSearchTerm] = useState('')
  const [filterEstado, setFilterEstado] = useState('todos')
  const [filterCliente, setFilterCliente] = useState('todos')
  const [filterFechaDesde, setFilterFechaDesde] = useState('')
  const [filterFechaHasta, setFilterFechaHasta] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [ordenToDelete, setOrdenToDelete] = useState(null)
  const [showImportModal, setShowImportModal] = useState(false)
  const [importData, setImportData] = useState(null)
  const [showGeneracionMasiva, setShowGeneracionMasiva] = useState(false)
  const [duplicating, setDuplicating] = useState(false)

  useEffect(() => {
    fetchOrdenes()
    fetchClientes()
  }, [])

  const filteredOrdenes = ordenes.filter(orden => {
    const matchSearch = 
      orden.numero_orden?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      orden.cliente_nombre?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchEstado = filterEstado === 'todos' || orden.estado === filterEstado
    const matchCliente = filterCliente === 'todos' || orden.cliente_id === parseInt(filterCliente)
    
    // Filtro por fecha
    let matchFecha = true
    if (filterFechaDesde) {
      const fechaOrden = new Date(orden.fecha_creacion || orden.created_at)
      const fechaDesde = new Date(filterFechaDesde)
      matchFecha = matchFecha && fechaOrden >= fechaDesde
    }
    if (filterFechaHasta) {
      const fechaOrden = new Date(orden.fecha_creacion || orden.created_at)
      const fechaHasta = new Date(filterFechaHasta)
      fechaHasta.setHours(23, 59, 59) // Incluir todo el día
      matchFecha = matchFecha && fechaOrden <= fechaHasta
    }
    
    return matchSearch && matchEstado && matchCliente && matchFecha
  })

  const clearFilters = () => {
    setSearchTerm('')
    setFilterEstado('todos')
    setFilterCliente('todos')
    setFilterFechaDesde('')
    setFilterFechaHasta('')
  }

  const activeFiltersCount = [
    filterEstado !== 'todos',
    filterCliente !== 'todos',
    filterFechaDesde !== '',
    filterFechaHasta !== ''
  ].filter(Boolean).length

  const handleImportExcel = async () => {
    try {
      const result = await window.electronAPI.excel.import()
      if (result && result.success) {
        setImportData(result)
        setShowImportModal(true)
      } else if (result?.error) {
        toast.error(result.error)
      }
    } catch (error) {
      toast.error('Error al importar Excel')
    }
  }

  const handleConfirmImport = async () => {
    if (!importData?.productos) return

    try {
      // Crear una nueva orden con los productos importados
      const nuevaOrden = await createOrden({
        numero_orden: `ORD-${Date.now()}`,
        cliente_id: null,
        fecha_entrega: null,
        estado: 'pendiente',
        notas: `Importado desde: ${importData.filename}`
      })

      // Agregar productos a la orden
      const productosConOrden = importData.productos.map(p => ({
        ...p,
        orden_id: nuevaOrden.id
      }))

      await window.electronAPI.productos.bulkCreate(productosConOrden)

      toast.success(`Orden creada con ${importData.totalRows} productos`)
      setShowImportModal(false)
      setImportData(null)
      fetchOrdenes()
      navigate(`/ordenes/${nuevaOrden.id}`)
    } catch (error) {
      toast.error('Error al crear la orden')
    }
  }

  const handleDeleteOrden = async () => {
    if (!ordenToDelete) return
    
    try {
      await deleteOrden(ordenToDelete.id)
      toast.success('Orden eliminada')
      setOrdenToDelete(null)
    } catch (error) {
      toast.error('Error al eliminar la orden')
    }
  }

  const handleDuplicateOrden = async (orden) => {
    setDuplicating(true)
    try {
      // Crear nueva orden con los mismos datos
      const nuevaOrden = await createOrden({
        numero_orden: `${orden.numero_orden}-COPIA-${Date.now().toString().slice(-4)}`,
        cliente_id: orden.cliente_id,
        fecha_entrega: orden.fecha_entrega,
        estado: 'pendiente',
        notas: `Duplicado de: ${orden.numero_orden}${orden.notas ? '\n' + orden.notas : ''}`
      })

      // Obtener productos de la orden original
      const productosOriginales = await window.electronAPI.productos.getByOrden(orden.id)
      
      if (productosOriginales && productosOriginales.length > 0) {
        // Duplicar productos sin el id original
        const productosNuevos = productosOriginales.map(p => {
          const { id, orden_id, created_at, updated_at, ...resto } = p
          return {
            ...resto,
            orden_id: nuevaOrden.id
          }
        })
        
        await window.electronAPI.productos.bulkCreate(productosNuevos)
      }

      toast.success(`Orden duplicada: ${nuevaOrden.numero_orden}`)
      fetchOrdenes()
      navigate(`/ordenes/${nuevaOrden.id}`)
    } catch (error) {
      console.error('Error duplicando orden:', error)
      toast.error('Error al duplicar la orden')
    } finally {
      setDuplicating(false)
    }
  }

  const handleExportExcel = async () => {
    try {
      // Preparar datos para exportar
      const dataToExport = filteredOrdenes.flatMap(orden => 
        (orden.productos || []).map(p => ({
          numero_orden: orden.numero_orden,
          cliente: orden.cliente_nombre,
          ...p
        }))
      )
      
      if (dataToExport.length === 0) {
        toast.error('No hay datos para exportar')
        return
      }

      await window.electronAPI.excel.export(dataToExport)
      toast.success('Excel exportado correctamente')
    } catch (error) {
      toast.error('Error al exportar')
    }
  }

  const getEstadoBadge = (estado) => {
    const config = {
      pendiente: { class: 'badge-warning', label: 'Pendiente' },
      en_proceso: { class: 'badge-info', label: 'En Proceso' },
      completada: { class: 'badge-success', label: 'Completada' },
      cancelada: { class: 'badge-danger', label: 'Cancelada' }
    }
    const { class: badgeClass, label } = config[estado] || { class: 'badge-neutral', label: estado }
    return <span className={`badge ${badgeClass}`}>{label}</span>
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Órdenes de Producción</h1>
          <p className="text-secondary-500">Gestiona tus órdenes y productos</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setShowGeneracionMasiva(true)} className="btn btn-secondary">
            <Printer className="w-4 h-4" />
            Generar Etiquetas
          </button>
          <button onClick={handleImportExcel} className="btn btn-secondary">
            <Upload className="w-4 h-4" />
            Importar Excel
          </button>
          <button onClick={handleExportExcel} className="btn btn-secondary">
            <Download className="w-4 h-4" />
            Exportar
          </button>
          <button onClick={() => setShowModal(true)} className="btn btn-primary">
            <Plus className="w-4 h-4" />
            Nueva Orden
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="card">
        <div className="card-body space-y-4">
          {/* Barra principal de búsqueda */}
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />
              <input
                type="text"
                placeholder="Buscar por número de orden o cliente..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input pl-10"
              />
            </div>
            <div className="flex gap-3">
              <select
                value={filterEstado}
                onChange={(e) => setFilterEstado(e.target.value)}
                className="select w-40"
              >
                <option value="todos">Todos los estados</option>
                <option value="pendiente">Pendiente</option>
                <option value="en_proceso">En Proceso</option>
                <option value="completada">Completada</option>
                <option value="cancelada">Cancelada</option>
              </select>
              <button 
                onClick={() => setShowFilters(!showFilters)}
                className={`btn ${showFilters ? 'btn-primary' : 'btn-secondary'} relative`}
              >
                <Filter className="w-4 h-4" />
                Filtros
                {activeFiltersCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-danger-500 text-white text-xs rounded-full flex items-center justify-center">
                    {activeFiltersCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Filtros avanzados expandibles */}
          {showFilters && (
            <div className="pt-4 border-t border-secondary-200 animate-fade-in">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="input-label">Cliente</label>
                  <select
                    value={filterCliente}
                    onChange={(e) => setFilterCliente(e.target.value)}
                    className="select"
                  >
                    <option value="todos">Todos los clientes</option>
                    {clientes.map(c => (
                      <option key={c.id} value={c.id}>{c.nombre}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="input-label">Fecha desde</label>
                  <input
                    type="date"
                    value={filterFechaDesde}
                    onChange={(e) => setFilterFechaDesde(e.target.value)}
                    className="input"
                  />
                </div>
                <div>
                  <label className="input-label">Fecha hasta</label>
                  <input
                    type="date"
                    value={filterFechaHasta}
                    onChange={(e) => setFilterFechaHasta(e.target.value)}
                    className="input"
                  />
                </div>
                <div className="flex items-end">
                  <button 
                    onClick={clearFilters}
                    className="btn btn-secondary w-full"
                  >
                    Limpiar filtros
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Resumen de resultados */}
          <div className="flex items-center justify-between text-sm text-secondary-500">
            <span>
              Mostrando {filteredOrdenes.length} de {ordenes.length} órdenes
            </span>
            {activeFiltersCount > 0 && (
              <button 
                onClick={clearFilters}
                className="text-primary-600 hover:text-primary-700"
              >
                Limpiar todos los filtros
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabla de Órdenes */}
      <div className="card">
        {loading ? (
          <div className="p-12 text-center">
            <div className="spinner text-primary-500 mx-auto"></div>
            <p className="mt-4 text-secondary-500">Cargando órdenes...</p>
          </div>
        ) : filteredOrdenes.length > 0 ? (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>N° Orden</th>
                  <th>Cliente</th>
                  <th>Fecha Creación</th>
                  <th>Fecha Entrega</th>
                  <th>Total Pares</th>
                  <th>Estado</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrdenes.map(orden => (
                  <tr 
                    key={orden.id} 
                    className="cursor-pointer"
                    onClick={() => navigate(`/ordenes/${orden.id}`)}
                  >
                    <td className="font-medium">
                      <HoverPreview
                        preview={
                          <OrdenPreviewCard 
                            orden={orden} 
                            productos={orden.productos || []}
                          />
                        }
                        width={320}
                      >
                        <span className="hover:text-primary-600 transition-colors">
                          {orden.numero_orden}
                        </span>
                      </HoverPreview>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-secondary-400" />
                        {orden.cliente_nombre || 'Sin asignar'}
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-secondary-400" />
                        {orden.fecha_creacion ? new Date(orden.fecha_creacion).toLocaleDateString() : '-'}
                      </div>
                    </td>
                    <td>
                      {orden.fecha_entrega ? new Date(orden.fecha_entrega).toLocaleDateString() : '-'}
                    </td>
                    <td className="font-semibold">{orden.total_pares_calc || 0}</td>
                    <td>{getEstadoBadge(orden.estado)}</td>
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-2" onClick={e => e.stopPropagation()}>
                        <button 
                          onClick={() => navigate(`/ordenes/${orden.id}`)}
                          className="btn btn-ghost btn-icon"
                          title="Ver detalles"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDuplicateOrden(orden)}
                          className="btn btn-ghost btn-icon text-primary-500 hover:bg-primary-50"
                          title="Duplicar orden"
                          disabled={duplicating}
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => setOrdenToDelete(orden)}
                          className="btn btn-ghost btn-icon text-danger-500 hover:bg-danger-50"
                          title="Eliminar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state py-12">
            <FileSpreadsheet className="empty-state-icon" />
            <p className="empty-state-title">No hay órdenes</p>
            <p className="empty-state-description">
              Crea una nueva orden o importa desde un archivo Excel
            </p>
            <div className="mt-4 flex gap-3">
              <button onClick={handleImportExcel} className="btn btn-secondary">
                <Upload className="w-4 h-4" />
                Importar Excel
              </button>
              <button onClick={() => setShowModal(true)} className="btn btn-primary">
                <Plus className="w-4 h-4" />
                Nueva Orden
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Nueva Orden */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Nueva Orden de Producción"
      >
        <OrdenForm 
          clientes={clientes}
          onSubmit={async (data) => {
            try {
              const nueva = await createOrden(data)
              toast.success('Orden creada')
              setShowModal(false)
              navigate(`/ordenes/${nueva.id}`)
            } catch (error) {
              toast.error('Error al crear la orden')
            }
          }}
          onCancel={() => setShowModal(false)}
        />
      </Modal>

      {/* Modal Confirmar Import */}
      <Modal
        isOpen={showImportModal}
        onClose={() => {
          setShowImportModal(false)
          setImportData(null)
        }}
        title="Confirmar Importación"
      >
        {importData && (
          <div className="space-y-4">
            <div className="bg-secondary-50 rounded-xl p-4">
              <p className="text-sm text-secondary-600">
                <strong>Archivo:</strong> {importData.filename}
              </p>
              <p className="text-sm text-secondary-600">
                <strong>Registros encontrados:</strong> {importData.totalRows}
              </p>
            </div>

            {importData.warnings?.length > 0 && (
              <div className="bg-warning-50 border border-warning-200 rounded-xl p-4">
                <p className="font-medium text-warning-800 mb-2">Advertencias:</p>
                <ul className="text-sm text-warning-700 space-y-1">
                  {importData.warnings.slice(0, 5).map((w, i) => (
                    <li key={i}>• {w}</li>
                  ))}
                  {importData.warnings.length > 5 && (
                    <li>... y {importData.warnings.length - 5} más</li>
                  )}
                </ul>
              </div>
            )}

            <div className="flex justify-end gap-3">
              <button 
                onClick={() => {
                  setShowImportModal(false)
                  setImportData(null)
                }}
                className="btn btn-secondary"
              >
                Cancelar
              </button>
              <button onClick={handleConfirmImport} className="btn btn-primary">
                Crear Orden con estos datos
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Confirmar Eliminación */}
      <Modal
        isOpen={!!ordenToDelete}
        onClose={() => setOrdenToDelete(null)}
        title="Eliminar Orden"
      >
        <div className="space-y-4">
          <p className="text-secondary-600">
            ¿Estás seguro de que deseas eliminar la orden <strong>{ordenToDelete?.numero_orden}</strong>?
            Esta acción no se puede deshacer y eliminará todos los productos asociados.
          </p>
          <div className="flex justify-end gap-3">
            <button onClick={() => setOrdenToDelete(null)} className="btn btn-secondary">
              Cancelar
            </button>
            <button onClick={handleDeleteOrden} className="btn btn-danger">
              <Trash2 className="w-4 h-4" />
              Eliminar
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal Generación Masiva de Etiquetas */}
      <GeneracionMasivaModal
        isOpen={showGeneracionMasiva}
        onClose={() => setShowGeneracionMasiva(false)}
        ordenes={filteredOrdenes}
      />
    </div>
  )
}

export default Ordenes
