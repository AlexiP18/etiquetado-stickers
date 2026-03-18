import React, { useEffect, useState, useMemo, useRef } from 'react'
import { 
  BarChart3, PieChart, TrendingUp, Calendar, Download, 
  Filter, RefreshCw, Package, Users, ClipboardList, Building2,
  FileSpreadsheet, FileText
} from 'lucide-react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler
} from 'chart.js'
import { Bar, Pie, Line, Doughnut } from 'react-chartjs-2'
import toast from 'react-hot-toast'

// Registrar componentes de Chart.js
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler
)

function Reportes() {
  const [loading, setLoading] = useState(true)
  const [ordenes, setOrdenes] = useState([])
  const [clientes, setClientes] = useState([])
  const [productos, setProductos] = useState([])
  const [marcas, setMarcas] = useState([])
  
  // Filtros
  const [periodoFiltro, setPeriodoFiltro] = useState('mes') // semana, mes, trimestre, año
  const [fechaInicio, setFechaInicio] = useState('')
  const [fechaFin, setFechaFin] = useState('')
  const [exporting, setExporting] = useState(false)
  
  // Refs para los gráficos
  const chartRefs = {
    tendencia: useRef(null),
    estados: useRef(null),
    clientes: useRef(null),
    marcas: useRef(null),
    tallas: useRef(null)
  }

  useEffect(() => {
    cargarDatos()
  }, [])

  const cargarDatos = async () => {
    setLoading(true)
    try {
      const [ordenesData, clientesData, productosData, marcasData] = await Promise.all([
        window.electronAPI.ordenes.getAll(),
        window.electronAPI.clientes.getAll(),
        window.electronAPI.getProductos(),
        window.electronAPI.marcas.getAll()
      ])
      setOrdenes(ordenesData || [])
      setClientes(clientesData || [])
      setProductos(productosData || [])
      setMarcas(marcasData || [])
    } catch (error) {
      console.error('Error cargando datos:', error)
    } finally {
      setLoading(false)
    }
  }

  // Filtrar órdenes por período
  const ordenesFiltradas = useMemo(() => {
    let filtered = [...ordenes]
    const now = new Date()
    
    if (fechaInicio && fechaFin) {
      filtered = filtered.filter(o => {
        const fecha = new Date(o.fecha_creacion)
        return fecha >= new Date(fechaInicio) && fecha <= new Date(fechaFin)
      })
    } else {
      switch (periodoFiltro) {
        case 'semana':
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          filtered = filtered.filter(o => new Date(o.fecha_creacion) >= weekAgo)
          break
        case 'mes':
          const monthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate())
          filtered = filtered.filter(o => new Date(o.fecha_creacion) >= monthAgo)
          break
        case 'trimestre':
          const quarterAgo = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate())
          filtered = filtered.filter(o => new Date(o.fecha_creacion) >= quarterAgo)
          break
        case 'año':
          const yearAgo = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate())
          filtered = filtered.filter(o => new Date(o.fecha_creacion) >= yearAgo)
          break
      }
    }
    return filtered
  }, [ordenes, periodoFiltro, fechaInicio, fechaFin])

  // Estadísticas calculadas
  const stats = useMemo(() => {
    const totalOrdenes = ordenesFiltradas.length
    const ordenesCompletadas = ordenesFiltradas.filter(o => o.estado === 'completada').length
    const ordenesPendientes = ordenesFiltradas.filter(o => o.estado === 'pendiente').length
    const ordenesEnProceso = ordenesFiltradas.filter(o => o.estado === 'en_proceso').length
    const totalPares = ordenesFiltradas.reduce((sum, o) => sum + (o.total_pares || 0), 0)
    
    return {
      totalOrdenes,
      ordenesCompletadas,
      ordenesPendientes,
      ordenesEnProceso,
      totalPares,
      tasaCompletado: totalOrdenes > 0 ? ((ordenesCompletadas / totalOrdenes) * 100).toFixed(1) : 0
    }
  }, [ordenesFiltradas])

  // Datos para gráfico de órdenes por estado
  const chartEstados = useMemo(() => ({
    labels: ['Pendientes', 'En Proceso', 'Completadas', 'Canceladas'],
    datasets: [{
      data: [
        ordenesFiltradas.filter(o => o.estado === 'pendiente').length,
        ordenesFiltradas.filter(o => o.estado === 'en_proceso').length,
        ordenesFiltradas.filter(o => o.estado === 'completada').length,
        ordenesFiltradas.filter(o => o.estado === 'cancelada').length,
      ],
      backgroundColor: ['#f59e0b', '#3b82f6', '#10b981', '#ef4444'],
      borderWidth: 0
    }]
  }), [ordenesFiltradas])

  // Datos para gráfico de órdenes por día/semana
  const chartTendencia = useMemo(() => {
    const grupos = {}
    ordenesFiltradas.forEach(orden => {
      const fecha = new Date(orden.fecha_creacion).toLocaleDateString('es-EC', { 
        day: '2-digit', 
        month: 'short' 
      })
      grupos[fecha] = (grupos[fecha] || 0) + 1
    })
    
    const labels = Object.keys(grupos).slice(-14) // Últimos 14 días
    const data = labels.map(l => grupos[l])
    
    return {
      labels,
      datasets: [{
        label: 'Órdenes',
        data,
        borderColor: '#8b5cf6',
        backgroundColor: 'rgba(139, 92, 246, 0.1)',
        fill: true,
        tension: 0.4
      }]
    }
  }, [ordenesFiltradas])

  // Datos para gráfico de marcas más usadas
  const chartMarcas = useMemo(() => {
    const conteoMarcas = {}
    productos.forEach(p => {
      const marcaNombre = marcas.find(m => m.id === p.marca_id)?.nombre || 'Sin marca'
      conteoMarcas[marcaNombre] = (conteoMarcas[marcaNombre] || 0) + 1
    })
    
    const sorted = Object.entries(conteoMarcas)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
    
    return {
      labels: sorted.map(([nombre]) => nombre),
      datasets: [{
        label: 'Productos',
        data: sorted.map(([, count]) => count),
        backgroundColor: [
          '#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#ec4899'
        ]
      }]
    }
  }, [productos, marcas])

  // Datos para gráfico de clientes top
  const chartClientes = useMemo(() => {
    const conteoClientes = {}
    ordenesFiltradas.forEach(o => {
      const clienteNombre = o.cliente_nombre || 'Sin cliente'
      conteoClientes[clienteNombre] = (conteoClientes[clienteNombre] || 0) + 1
    })
    
    const sorted = Object.entries(conteoClientes)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
    
    return {
      labels: sorted.map(([nombre]) => nombre.substring(0, 15)),
      datasets: [{
        label: 'Órdenes',
        data: sorted.map(([, count]) => count),
        backgroundColor: '#3b82f6',
        borderRadius: 8
      }]
    }
  }, [ordenesFiltradas])

  // Datos para gráfico de tallas más pedidas
  const chartTallas = useMemo(() => {
    const conteoTallas = {}
    for (let t = 21; t <= 43; t++) {
      conteoTallas[t] = productos.reduce((sum, p) => sum + (p[`talla_${t}`] || 0), 0)
    }
    
    return {
      labels: Object.keys(conteoTallas),
      datasets: [{
        label: 'Pares',
        data: Object.values(conteoTallas),
        backgroundColor: '#10b981',
        borderRadius: 4
      }]
    }
  }, [productos])

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          padding: 20,
          usePointStyle: true
        }
      }
    }
  }

  const barOptions = {
    ...chartOptions,
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(0,0,0,0.05)' }
      },
      x: {
        grid: { display: false }
      }
    }
  }

  // Función para exportar a Excel
  const handleExportExcel = async () => {
    setExporting(true)
    try {
      const data = [
        // Resumen general
        { seccion: 'RESUMEN GENERAL', campo: '', valor: '' },
        { seccion: '', campo: 'Total Órdenes', valor: stats.totalOrdenes },
        { seccion: '', campo: 'Órdenes Pendientes', valor: stats.ordenesPendientes },
        { seccion: '', campo: 'Órdenes En Proceso', valor: stats.ordenesEnProceso },
        { seccion: '', campo: 'Órdenes Completadas', valor: stats.ordenesCompletadas },
        { seccion: '', campo: 'Total Pares', valor: stats.totalPares },
        { seccion: '', campo: 'Tasa de Completado', valor: `${stats.tasaCompletado}%` },
        { seccion: '', campo: '', valor: '' },
        // Estados
        { seccion: 'DISTRIBUCIÓN POR ESTADO', campo: '', valor: '' },
        ...chartEstados.labels.map((label, i) => ({
          seccion: '', campo: label, valor: chartEstados.datasets[0].data[i]
        })),
        { seccion: '', campo: '', valor: '' },
        // Clientes top
        { seccion: 'TOP CLIENTES', campo: '', valor: '' },
        ...chartClientes.labels.map((label, i) => ({
          seccion: '', campo: label, valor: chartClientes.datasets[0].data[i]
        })),
        { seccion: '', campo: '', valor: '' },
        // Marcas
        { seccion: 'TOP MARCAS', campo: '', valor: '' },
        ...chartMarcas.labels.map((label, i) => ({
          seccion: '', campo: label, valor: chartMarcas.datasets[0].data[i]
        })),
        { seccion: '', campo: '', valor: '' },
        // Tallas
        { seccion: 'DISTRIBUCIÓN DE TALLAS', campo: '', valor: '' },
        ...chartTallas.labels.map((label, i) => ({
          seccion: '', campo: `Talla ${label}`, valor: chartTallas.datasets[0].data[i]
        })),
      ]

      await window.electronAPI.excel.export(data, `reporte_${periodoFiltro}_${new Date().toISOString().split('T')[0]}`)
      toast.success('Reporte exportado a Excel')
    } catch (error) {
      console.error('Error exportando:', error)
      toast.error('Error al exportar a Excel')
    } finally {
      setExporting(false)
    }
  }

  // Función para exportar a PDF con gráficos
  const handleExportPDF = async () => {
    setExporting(true)
    try {
      // Capturar todos los gráficos como imágenes
      const chartImages = {}
      
      for (const [key, ref] of Object.entries(chartRefs)) {
        if (ref.current) {
          chartImages[key] = ref.current.toBase64Image()
        }
      }

      // Crear PDF con jsPDF
      const { jsPDF } = await import('jspdf')
      const doc = new jsPDF('p', 'mm', 'a4')
      const pageWidth = doc.internal.pageSize.getWidth()
      
      // Título
      doc.setFontSize(20)
      doc.setTextColor(30, 41, 59)
      doc.text('Reporte de Estadísticas', pageWidth / 2, 20, { align: 'center' })
      
      // Subtítulo con período
      doc.setFontSize(12)
      doc.setTextColor(100, 116, 139)
      const periodoTexto = fechaInicio && fechaFin 
        ? `${fechaInicio} - ${fechaFin}`
        : `Último ${periodoFiltro}`
      doc.text(`Período: ${periodoTexto}`, pageWidth / 2, 28, { align: 'center' })
      doc.text(`Generado: ${new Date().toLocaleDateString('es-EC')}`, pageWidth / 2, 34, { align: 'center' })

      // Resumen estadístico
      doc.setFontSize(14)
      doc.setTextColor(30, 41, 59)
      doc.text('Resumen General', 14, 48)
      
      doc.setFontSize(10)
      doc.setTextColor(71, 85, 105)
      const statsText = [
        `Total Órdenes: ${stats.totalOrdenes}`,
        `Pendientes: ${stats.ordenesPendientes}`,
        `En Proceso: ${stats.ordenesEnProceso}`,
        `Completadas: ${stats.ordenesCompletadas}`,
        `Total Pares: ${stats.totalPares.toLocaleString()}`,
        `Tasa Completado: ${stats.tasaCompletado}%`
      ]
      
      let y = 56
      statsText.forEach(text => {
        doc.text(text, 14, y)
        y += 6
      })

      // Gráficos
      y = 95
      const chartWidth = 85
      const chartHeight = 60

      // Tendencia y Estados en la primera fila
      if (chartImages.tendencia) {
        doc.setFontSize(11)
        doc.setTextColor(30, 41, 59)
        doc.text('Tendencia de Órdenes', 14, y - 5)
        doc.addImage(chartImages.tendencia, 'PNG', 14, y, chartWidth, chartHeight)
      }
      
      if (chartImages.estados) {
        doc.text('Distribución por Estado', 105, y - 5)
        doc.addImage(chartImages.estados, 'PNG', 105, y, chartWidth, chartHeight)
      }

      y += chartHeight + 20

      // Clientes y Marcas en la segunda fila
      if (chartImages.clientes) {
        doc.text('Top Clientes', 14, y - 5)
        doc.addImage(chartImages.clientes, 'PNG', 14, y, chartWidth, chartHeight)
      }
      
      if (chartImages.marcas) {
        doc.text('Top Marcas', 105, y - 5)
        doc.addImage(chartImages.marcas, 'PNG', 105, y, chartWidth, chartHeight)
      }

      // Nueva página para tallas
      doc.addPage()
      
      doc.setFontSize(14)
      doc.text('Distribución de Tallas', 14, 20)
      
      if (chartImages.tallas) {
        doc.addImage(chartImages.tallas, 'PNG', 14, 28, pageWidth - 28, 80)
      }

      // Footer
      doc.setFontSize(8)
      doc.setTextColor(148, 163, 184)
      doc.text('StickerApp Pro - Sistema de Etiquetado', pageWidth / 2, 285, { align: 'center' })

      // Guardar PDF
      doc.save(`reporte_${periodoFiltro}_${new Date().toISOString().split('T')[0]}.pdf`)
      toast.success('Reporte exportado a PDF')
    } catch (error) {
      console.error('Error exportando PDF:', error)
      toast.error('Error al exportar a PDF')
    } finally {
      setExporting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">Reportes y Estadísticas</h1>
          <p className="text-secondary-500 dark:text-slate-400">Análisis de producción y ventas</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={cargarDatos}
            className="btn btn-secondary flex items-center gap-2"
            disabled={exporting}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
          <button 
            onClick={handleExportExcel}
            className="btn btn-secondary flex items-center gap-2"
            disabled={exporting}
          >
            <FileSpreadsheet className="w-4 h-4" />
            Excel
          </button>
          <button 
            onClick={handleExportPDF}
            className="btn btn-primary flex items-center gap-2"
            disabled={exporting}
          >
            {exporting ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <FileText className="w-4 h-4" />
            )}
            PDF
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="card p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-secondary-400" />
            <span className="text-sm font-medium text-secondary-700 dark:text-slate-300">Período:</span>
          </div>
          <div className="flex gap-2">
            {['semana', 'mes', 'trimestre', 'año'].map(periodo => (
              <button
                key={periodo}
                onClick={() => {
                  setPeriodoFiltro(periodo)
                  setFechaInicio('')
                  setFechaFin('')
                }}
                className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                  periodoFiltro === periodo && !fechaInicio
                    ? 'bg-primary-500 text-white'
                    : 'bg-secondary-100 dark:bg-slate-700 text-secondary-700 dark:text-slate-300 hover:bg-secondary-200 dark:hover:bg-slate-600'
                }`}
              >
                {periodo.charAt(0).toUpperCase() + periodo.slice(1)}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <Calendar className="w-4 h-4 text-secondary-400" />
            <input
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              className="input py-1.5 text-sm"
            />
            <span className="text-secondary-400">-</span>
            <input
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              className="input py-1.5 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="card p-4 text-center">
          <ClipboardList className="w-8 h-8 text-primary-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">{stats.totalOrdenes}</p>
          <p className="text-xs text-secondary-500 dark:text-slate-400">Total Órdenes</p>
        </div>
        <div className="card p-4 text-center">
          <div className="w-8 h-8 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center mx-auto mb-2">
            <span className="text-yellow-600 dark:text-yellow-400 font-bold text-sm">{stats.ordenesPendientes}</span>
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">{stats.ordenesPendientes}</p>
          <p className="text-xs text-secondary-500 dark:text-slate-400">Pendientes</p>
        </div>
        <div className="card p-4 text-center">
          <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mx-auto mb-2">
            <span className="text-blue-600 dark:text-blue-400 font-bold text-sm">{stats.ordenesEnProceso}</span>
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">{stats.ordenesEnProceso}</p>
          <p className="text-xs text-secondary-500 dark:text-slate-400">En Proceso</p>
        </div>
        <div className="card p-4 text-center">
          <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-2">
            <span className="text-green-600 dark:text-green-400 font-bold text-sm">{stats.ordenesCompletadas}</span>
          </div>
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">{stats.ordenesCompletadas}</p>
          <p className="text-xs text-secondary-500 dark:text-slate-400">Completadas</p>
        </div>
        <div className="card p-4 text-center">
          <Package className="w-8 h-8 text-purple-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">{stats.totalPares.toLocaleString()}</p>
          <p className="text-xs text-secondary-500 dark:text-slate-400">Total Pares</p>
        </div>
        <div className="card p-4 text-center">
          <TrendingUp className="w-8 h-8 text-green-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-secondary-900 dark:text-white">{stats.tasaCompletado}%</p>
          <p className="text-xs text-secondary-500 dark:text-slate-400">Tasa Completado</p>
        </div>
      </div>

      {/* Gráficos principales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tendencia de órdenes */}
        <div className="card p-6">
          <h3 className="font-semibold text-secondary-900 dark:text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-purple-500" />
            Tendencia de Órdenes
          </h3>
          <div className="h-64">
            <Line ref={chartRefs.tendencia} data={chartTendencia} options={barOptions} />
          </div>
        </div>

        {/* Estado de órdenes */}
        <div className="card p-6">
          <h3 className="font-semibold text-secondary-900 dark:text-white mb-4 flex items-center gap-2">
            <PieChart className="w-5 h-5 text-blue-500" />
            Distribución por Estado
          </h3>
          <div className="h-64">
            <Doughnut ref={chartRefs.estados} data={chartEstados} options={chartOptions} />
          </div>
        </div>

        {/* Clientes top */}
        <div className="card p-6">
          <h3 className="font-semibold text-secondary-900 dark:text-white mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-500" />
            Clientes con más Órdenes
          </h3>
          <div className="h-64">
            <Bar ref={chartRefs.clientes} data={chartClientes} options={barOptions} />
          </div>
        </div>

        {/* Marcas más usadas */}
        <div className="card p-6">
          <h3 className="font-semibold text-secondary-900 dark:text-white mb-4 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-purple-500" />
            Marcas más Usadas
          </h3>
          <div className="h-64">
            <Pie ref={chartRefs.marcas} data={chartMarcas} options={chartOptions} />
          </div>
        </div>
      </div>

      {/* Gráfico de tallas */}
      <div className="card p-6">
        <h3 className="font-semibold text-secondary-900 dark:text-white mb-4 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-green-500" />
          Distribución de Tallas
        </h3>
        <div className="h-64">
          <Bar ref={chartRefs.tallas} data={chartTallas} options={barOptions} />
        </div>
      </div>
    </div>
  )
}

export default Reportes
