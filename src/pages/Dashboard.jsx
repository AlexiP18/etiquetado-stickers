import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  ClipboardList, 
  Package, 
  Users, 
  FileText,
  TrendingUp,
  Calendar,
  ArrowRight,
  Plus,
  Upload,
  Tag,
  Palette,
  Image,
  Clock
} from 'lucide-react'
import { useOrdenesStore, useClientesStore } from '../stores'
import toast from 'react-hot-toast'
import ImportExcelModal from '../components/ImportExcelModal'
import { RecentActivityCard } from '../components/ActivityTimeline'

function Dashboard() {
  const navigate = useNavigate()
  const { ordenes, fetchOrdenes, loading: loadingOrdenes } = useOrdenesStore()
  const { clientes, fetchClientes, loading: loadingClientes } = useClientesStore()
  const [showImportModal, setShowImportModal] = useState(false)
  const [stats, setStats] = useState({
    totalOrdenes: 0,
    ordenesActivas: 0,
    ordenesCompletadas: 0,
    totalPares: 0,
    totalClientes: 0,
    totalMarcas: 0,
    totalColores: 0,
    totalImagenes: 0
  })

  useEffect(() => {
    fetchOrdenes()
    fetchClientes()
    loadExtraStats()
  }, [])

  const loadExtraStats = async () => {
    try {
      const [marcas, colores, imagenes] = await Promise.all([
        window.electronAPI.getMarcas(),
        window.electronAPI.getColores(),
        window.electronAPI.getImagenes()
      ])
      setStats(prev => ({
        ...prev,
        totalMarcas: marcas?.length || 0,
        totalColores: colores?.length || 0,
        totalImagenes: imagenes?.length || 0
      }))
    } catch (e) {
      console.error('Error loading extra stats:', e)
    }
  }

  useEffect(() => {
    const ordenesActivas = ordenes.filter(o => o.estado === 'pendiente' || o.estado === 'en_proceso')
    const ordenesCompletadas = ordenes.filter(o => o.estado === 'completada')
    const totalPares = ordenes.reduce((sum, o) => sum + (o.total_pares_calc || 0), 0)
    
    setStats(prev => ({
      ...prev,
      totalOrdenes: ordenes.length,
      ordenesActivas: ordenesActivas.length,
      ordenesCompletadas: ordenesCompletadas.length,
      totalPares,
      totalClientes: clientes.length
    }))
  }, [ordenes, clientes])

  const handleImportComplete = (result) => {
    fetchOrdenes()
    if (result.ordenId) {
      navigate(`/ordenes/${result.ordenId}`)
    }
  }

  const StatCard = ({ title, value, icon: Icon, color, onClick }) => (
    <div 
      className={`card p-6 cursor-pointer hover:shadow-lg transition-all duration-200 ${onClick ? 'hover:scale-[1.02]' : ''}`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-secondary-500 mb-1">{title}</p>
          <p className="text-3xl font-bold text-secondary-900">{value}</p>
        </div>
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${color}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  )

  const ordenesRecientes = ordenes.slice(0, 5)

  const getEstadoBadge = (estado) => {
    const badges = {
      pendiente: 'badge-warning',
      en_proceso: 'badge-info',
      completada: 'badge-success',
      cancelada: 'badge-danger'
    }
    const labels = {
      pendiente: 'Pendiente',
      en_proceso: 'En Proceso',
      completada: 'Completada',
      cancelada: 'Cancelada'
    }
    return (
      <span className={`badge ${badges[estado] || 'badge-neutral'}`}>
        {labels[estado] || estado}
      </span>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header con acciones rápidas */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Dashboard</h1>
          <p className="text-secondary-500">Resumen de tu actividad</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setShowImportModal(true)}
            className="btn btn-secondary"
          >
            <Upload className="w-4 h-4" />
            Importar Excel
          </button>
          <button 
            onClick={() => navigate('/ordenes')}
            className="btn btn-primary"
          >
            <Plus className="w-4 h-4" />
            Nueva Orden
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Total Órdenes" 
          value={stats.totalOrdenes}
          icon={ClipboardList}
          color="bg-primary-500"
          onClick={() => navigate('/ordenes')}
        />
        <StatCard 
          title="Órdenes Activas" 
          value={stats.ordenesActivas}
          icon={TrendingUp}
          color="bg-warning-500"
        />
        <StatCard 
          title="Completadas" 
          value={stats.ordenesCompletadas}
          icon={Package}
          color="bg-success-500"
        />
        <StatCard 
          title="Total Pares" 
          value={stats.totalPares.toLocaleString()}
          icon={Tag}
          color="bg-purple-500"
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard 
          title="Clientes" 
          value={stats.totalClientes}
          icon={Users}
          color="bg-secondary-500"
          onClick={() => navigate('/clientes')}
        />
        <StatCard 
          title="Marcas" 
          value={stats.totalMarcas}
          icon={FileText}
          color="bg-indigo-500"
          onClick={() => navigate('/marcas')}
        />
        <StatCard 
          title="Colores" 
          value={stats.totalColores}
          icon={Palette}
          color="bg-pink-500"
          onClick={() => navigate('/colores')}
        />
        <StatCard 
          title="Imágenes" 
          value={stats.totalImagenes}
          icon={Image}
          color="bg-cyan-500"
          onClick={() => navigate('/imagenes')}
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Órdenes Recientes */}
        <div className="lg:col-span-2 card">
          <div className="card-header flex items-center justify-between">
            <h3 className="font-semibold text-secondary-900">Órdenes Recientes</h3>
            <button 
              onClick={() => navigate('/ordenes')}
              className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
            >
              Ver todas <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="card-body p-0">
            {loadingOrdenes ? (
              <div className="p-8 text-center">
                <div className="spinner text-primary-500"></div>
              </div>
            ) : ordenesRecientes.length > 0 ? (
              <div className="divide-y divide-secondary-100">
                {ordenesRecientes.map(orden => (
                  <div 
                    key={orden.id}
                    className="p-4 hover:bg-secondary-50 cursor-pointer transition-colors"
                    onClick={() => navigate(`/ordenes/${orden.id}`)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-secondary-900">
                          Orden #{orden.numero_orden}
                        </p>
                        <p className="text-sm text-secondary-500">
                          {orden.cliente_nombre || 'Sin cliente'}
                        </p>
                      </div>
                      <div className="text-right">
                        {getEstadoBadge(orden.estado)}
                        <p className="text-sm text-secondary-500 mt-1">
                          {orden.total_pares_calc || 0} pares
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state py-8">
                <ClipboardList className="empty-state-icon" />
                <p className="empty-state-title">Sin órdenes</p>
                <p className="empty-state-description">
                  Crea tu primera orden o importa desde Excel
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Acciones Rápidas */}
        <div className="space-y-6">
          <div className="card">
            <div className="card-header">
              <h3 className="font-semibold text-secondary-900">Acciones Rápidas</h3>
            </div>
            <div className="card-body space-y-3">
              <button 
                onClick={() => navigate('/ordenes')}
                className="w-full btn btn-secondary justify-start"
              >
                <ClipboardList className="w-4 h-4" />
                Nueva Orden de Producción
              </button>
              <button 
                onClick={() => navigate('/imagenes')}
                className="w-full btn btn-secondary justify-start"
              >
                <Package className="w-4 h-4" />
                Gestionar Imágenes
              </button>
              <button 
                onClick={() => navigate('/plantillas')}
                className="w-full btn btn-secondary justify-start"
              >
                <FileText className="w-4 h-4" />
                Diseñar Etiquetas
              </button>
              <button 
                onClick={async () => {
                  try {
                    await window.electronAPI.excel.downloadTemplate()
                    toast.success('Plantilla descargada')
                  } catch (e) {
                    toast.error('Error al descargar plantilla')
                  }
                }}
                className="w-full btn btn-secondary justify-start"
              >
                <Calendar className="w-4 h-4" />
                Descargar Plantilla Excel
              </button>
            </div>
          </div>

          {/* Actividad Reciente */}
          <RecentActivityCard autoLoad={true} />
        </div>
      </div>

      {/* Quick Tips */}
      <div className="card bg-gradient-to-r from-primary-500 to-primary-600 text-white">
        <div className="card-body">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold mb-1">¡Bienvenido a StickerApp Pro!</h3>
              <p className="text-primary-100 text-sm">
                Comienza importando un archivo Excel con tus órdenes de producción, 
                o crea una nueva orden manualmente. Puedes gestionar imágenes, 
                colores y diseñar tus propias plantillas de etiquetas.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de Importación Excel */}
      <ImportExcelModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImportComplete={handleImportComplete}
      />
    </div>
  )
}

export default Dashboard
