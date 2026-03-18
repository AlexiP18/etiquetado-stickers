import React, { useEffect, useState, useRef } from 'react'
import { Save, FolderOpen, Database, Printer, Info, RefreshCw, Clock, CheckCircle, AlertCircle, Calendar, Moon, Sun, Monitor, Archive, Download, Upload, FileJson } from 'lucide-react'
import toast from 'react-hot-toast'
import { useTheme } from '../App'

function Configuracion() {
  const [config, setConfig] = useState({
    empresa: '',
    direccion: '',
    telefono: '',
    ruta_backup: '',
    impresora_default: '',
    auto_backup: false,
    backup_frequency: 'daily', // hourly, daily, weekly
    backup_time: '18:00',
    last_backup: null,
    tema: 'light'
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dbStats, setDbStats] = useState(null)
  const [backupStatus, setBackupStatus] = useState({ running: false, lastResult: null })
  const [nextBackup, setNextBackup] = useState(null)
  const backupIntervalRef = useRef(null)

  useEffect(() => {
    loadConfig()
    loadDbStats()
    
    return () => {
      // Limpiar interval al desmontar
      if (backupIntervalRef.current) {
        clearInterval(backupIntervalRef.current)
      }
    }
  }, [])

  // Configurar backup automático cuando cambian las opciones
  useEffect(() => {
    setupAutoBackup()
    calculateNextBackup()
  }, [config.auto_backup, config.backup_frequency, config.backup_time, config.ruta_backup])

  const setupAutoBackup = () => {
    // Limpiar interval existente
    if (backupIntervalRef.current) {
      clearInterval(backupIntervalRef.current)
      backupIntervalRef.current = null
    }

    if (!config.auto_backup || !config.ruta_backup) return

    // Calcular intervalo según frecuencia
    let checkInterval = 60000 // Verificar cada minuto
    
    backupIntervalRef.current = setInterval(() => {
      checkAndRunBackup()
    }, checkInterval)
  }

  const checkAndRunBackup = async () => {
    if (!config.auto_backup || !config.ruta_backup) return

    const now = new Date()
    const [targetHour, targetMinute] = config.backup_time.split(':').map(Number)
    
    // Verificar si es hora de hacer backup
    if (now.getHours() === targetHour && now.getMinutes() === targetMinute) {
      let shouldBackup = false
      const lastBackup = config.last_backup ? new Date(config.last_backup) : null

      switch (config.backup_frequency) {
        case 'hourly':
          // Cada hora
          shouldBackup = !lastBackup || (now - lastBackup) >= 3600000
          break
        case 'daily':
          // Una vez al día
          shouldBackup = !lastBackup || now.toDateString() !== lastBackup.toDateString()
          break
        case 'weekly':
          // Una vez a la semana (cada 7 días)
          shouldBackup = !lastBackup || (now - lastBackup) >= 604800000
          break
        default:
          shouldBackup = false
      }

      if (shouldBackup) {
        await runAutoBackup()
      }
    }
    
    calculateNextBackup()
  }

  const runAutoBackup = async () => {
    setBackupStatus({ running: true, lastResult: null })
    
    try {
      const result = await window.electronAPI.createBackup(config.ruta_backup)
      
      if (result.success) {
        const newConfig = { ...config, last_backup: new Date().toISOString() }
        setConfig(newConfig)
        await window.electronAPI.updateConfiguracion(newConfig)
        setBackupStatus({ running: false, lastResult: 'success' })
        toast.success('Respaldo automático completado', { icon: '💾' })
      } else {
        setBackupStatus({ running: false, lastResult: 'error' })
        toast.error('Error en respaldo automático')
      }
    } catch (error) {
      setBackupStatus({ running: false, lastResult: 'error' })
    }
  }

  const calculateNextBackup = () => {
    if (!config.auto_backup || !config.ruta_backup) {
      setNextBackup(null)
      return
    }

    const now = new Date()
    const [targetHour, targetMinute] = config.backup_time.split(':').map(Number)
    const next = new Date(now)
    next.setHours(targetHour, targetMinute, 0, 0)

    if (next <= now) {
      // Si ya pasó la hora hoy, programar para mañana o según frecuencia
      switch (config.backup_frequency) {
        case 'hourly':
          next.setHours(now.getHours() + 1)
          break
        case 'daily':
          next.setDate(next.getDate() + 1)
          break
        case 'weekly':
          next.setDate(next.getDate() + 7)
          break
      }
    }

    setNextBackup(next)
  }

  const loadConfig = async () => {
    try {
      const result = await window.electronAPI.getConfiguracion()
      if (result) {
        setConfig(prev => ({ ...prev, ...result }))
      }
    } catch (error) {
      console.error('Error loading config:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadDbStats = async () => {
    try {
      // Obtener estadísticas de la base de datos
      const [ordenes, clientes, productos, marcas, colores, imagenes, plantillas] = await Promise.all([
        window.electronAPI.getOrdenes(),
        window.electronAPI.getClientes(),
        window.electronAPI.getProductos(),
        window.electronAPI.getMarcas(),
        window.electronAPI.getColores(),
        window.electronAPI.getImagenes(),
        window.electronAPI.getPlantillas()
      ])
      
      setDbStats({
        ordenes: ordenes?.length || 0,
        clientes: clientes?.length || 0,
        productos: productos?.length || 0,
        marcas: marcas?.length || 0,
        colores: colores?.length || 0,
        imagenes: imagenes?.length || 0,
        plantillas: plantillas?.length || 0
      })
    } catch (error) {
      console.error('Error loading stats:', error)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await window.electronAPI.updateConfiguracion(config)
      toast.success('Configuración guardada')
    } catch (error) {
      toast.error('Error al guardar')
    } finally {
      setSaving(false)
    }
  }

  const handleSelectFolder = async () => {
    try {
      const result = await window.electronAPI.selectFolder()
      if (result) {
        setConfig({ ...config, ruta_backup: result })
      }
    } catch (error) {
      // El usuario canceló o no está disponible
    }
  }

  const handleBackupNow = async () => {
    try {
      toast.loading('Creando respaldo...')
      const result = await window.electronAPI.createBackup(config.ruta_backup)
      toast.dismiss()
      if (result.success) {
        toast.success('Respaldo creado exitosamente')
      } else {
        toast.error(result.error || 'Error al crear respaldo')
      }
    } catch (error) {
      toast.dismiss()
      toast.error('Error al crear respaldo')
    }
  }

  const handleRestoreBackup = async () => {
    if (!confirm('¿Restaurar desde un respaldo? Los datos actuales serán reemplazados.')) return
    
    try {
      const result = await window.electronAPI.restoreBackup()
      if (result.success) {
        toast.success('Respaldo restaurado. La aplicación se reiniciará.')
        setTimeout(() => {
          window.electronAPI.restartApp()
        }, 2000)
      } else {
        toast.error(result.error || 'Error al restaurar')
      }
    } catch (error) {
      toast.error('Error al restaurar respaldo')
    }
  }

  // Hook de tema
  const { setTheme } = useTheme()

  const handleThemeChange = (newTheme) => {
    setConfig({ ...config, tema: newTheme })
    setTheme(newTheme)
  }

  // Componente para opción de tema
  const ThemeOption = ({ value, label, icon: Icon, selected, onClick }) => (
    <button
      type="button"
      onClick={onClick}
      className={`
        p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2
        ${selected 
          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' 
          : 'border-secondary-200 hover:border-secondary-300 dark:border-slate-600'
        }
      `}
    >
      <Icon className={`w-6 h-6 ${selected ? 'text-primary-500' : 'text-secondary-400'}`} />
      <span className={`text-sm font-medium ${selected ? 'text-primary-600' : 'text-secondary-600'}`}>
        {label}
      </span>
    </button>
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="spinner text-primary-500"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-secondary-900">Configuración</h1>
        <p className="text-secondary-500">Ajustes generales de la aplicación</p>
      </div>

      {/* Información de la empresa */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title flex items-center gap-2">
            <Info className="w-5 h-5 text-primary-500" />
            Información de la Empresa
          </h2>
        </div>
        <div className="card-body space-y-4">
          <div>
            <label className="input-label">Nombre de la empresa</label>
            <input
              type="text"
              value={config.empresa}
              onChange={(e) => setConfig({ ...config, empresa: e.target.value })}
              className="input"
              placeholder="Mi Empresa S.A."
            />
          </div>
          <div>
            <label className="input-label">Dirección</label>
            <input
              type="text"
              value={config.direccion}
              onChange={(e) => setConfig({ ...config, direccion: e.target.value })}
              className="input"
              placeholder="Calle Principal #123"
            />
          </div>
          <div>
            <label className="input-label">Teléfono</label>
            <input
              type="text"
              value={config.telefono}
              onChange={(e) => setConfig({ ...config, telefono: e.target.value })}
              className="input"
              placeholder="+52 123 456 7890"
            />
          </div>
        </div>
      </div>

      {/* Base de datos y respaldos */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title flex items-center gap-2">
            <Database className="w-5 h-5 text-primary-500" />
            Base de Datos
          </h2>
        </div>
        <div className="card-body space-y-4">
          {dbStats && (
            <div className="grid grid-cols-4 gap-4 p-4 bg-secondary-50 rounded-xl">
              <div className="text-center">
                <p className="text-2xl font-bold text-primary-600">{dbStats.ordenes}</p>
                <p className="text-xs text-secondary-500">Órdenes</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-primary-600">{dbStats.clientes}</p>
                <p className="text-xs text-secondary-500">Clientes</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-primary-600">{dbStats.productos}</p>
                <p className="text-xs text-secondary-500">Productos</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-primary-600">{dbStats.imagenes}</p>
                <p className="text-xs text-secondary-500">Imágenes</p>
              </div>
            </div>
          )}

          <div>
            <label className="input-label">Carpeta de respaldos</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={config.ruta_backup}
                onChange={(e) => setConfig({ ...config, ruta_backup: e.target.value })}
                className="input flex-1"
                placeholder="C:\Respaldos\Etiquetado"
                readOnly
              />
              <button onClick={handleSelectFolder} className="btn btn-secondary">
                <FolderOpen className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="autoBackup"
              checked={config.auto_backup}
              onChange={(e) => setConfig({ ...config, auto_backup: e.target.checked })}
              className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
            />
            <label htmlFor="autoBackup" className="text-sm text-secondary-700">
              Activar respaldo automático programado
            </label>
          </div>

          {/* Opciones de backup automático */}
          {config.auto_backup && (
            <div className="ml-7 p-4 bg-primary-50 rounded-xl space-y-4 animate-fade-in">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Frecuencia</label>
                  <select
                    value={config.backup_frequency}
                    onChange={(e) => setConfig({ ...config, backup_frequency: e.target.value })}
                    className="input"
                  >
                    <option value="hourly">Cada hora</option>
                    <option value="daily">Diario</option>
                    <option value="weekly">Semanal</option>
                  </select>
                </div>
                <div>
                  <label className="input-label">Hora del backup</label>
                  <input
                    type="time"
                    value={config.backup_time}
                    onChange={(e) => setConfig({ ...config, backup_time: e.target.value })}
                    className="input"
                  />
                </div>
              </div>

              {/* Estado del backup */}
              <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                <div className="flex items-center gap-3">
                  {backupStatus.running ? (
                    <div className="spinner w-5 h-5 text-primary-500" />
                  ) : backupStatus.lastResult === 'success' ? (
                    <CheckCircle className="w-5 h-5 text-success-500" />
                  ) : backupStatus.lastResult === 'error' ? (
                    <AlertCircle className="w-5 h-5 text-danger-500" />
                  ) : (
                    <Clock className="w-5 h-5 text-secondary-400" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-secondary-700">
                      {backupStatus.running 
                        ? 'Creando respaldo...' 
                        : nextBackup 
                          ? `Próximo: ${nextBackup.toLocaleString()}`
                          : 'Esperando configuración'}
                    </p>
                    {config.last_backup && (
                      <p className="text-xs text-secondary-500">
                        Último: {new Date(config.last_backup).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  onClick={runAutoBackup}
                  disabled={backupStatus.running || !config.ruta_backup}
                  className="btn btn-sm btn-secondary"
                >
                  <Calendar className="w-4 h-4" />
                  Ejecutar ahora
                </button>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button 
              onClick={handleBackupNow}
              className="btn btn-secondary"
              disabled={!config.ruta_backup}
            >
              <Save className="w-4 h-4" />
              Crear Respaldo Ahora
            </button>
            <button 
              onClick={handleRestoreBackup}
              className="btn btn-secondary"
            >
              <RefreshCw className="w-4 h-4" />
              Restaurar Respaldo
            </button>
          </div>
        </div>
      </div>

      {/* Respaldo Completo ZIP */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title flex items-center gap-2">
            <Archive className="w-5 h-5 text-primary-500" />
            Respaldo Completo (ZIP)
          </h2>
          <p className="text-sm text-secondary-500 mt-1">
            Exporta o importa todos los datos incluyendo imágenes
          </p>
        </div>
        <div className="card-body space-y-4">
          <div className="p-4 bg-secondary-50 dark:bg-slate-800 rounded-xl">
            <p className="text-sm text-secondary-600 dark:text-slate-400 mb-3">
              El respaldo completo incluye:
            </p>
            <ul className="text-sm text-secondary-500 dark:text-slate-400 space-y-1 ml-4 list-disc">
              <li>Base de datos completa</li>
              <li>Todas las imágenes de productos</li>
              <li>Configuraciones del sistema</li>
              <li>Metadatos de la exportación</li>
            </ul>
          </div>

          <div className="flex gap-3">
            <button 
              onClick={async () => {
                try {
                  toast.loading('Creando respaldo ZIP...')
                  const result = await window.electronAPI.backup.createFull()
                  toast.dismiss()
                  if (result.success) {
                    toast.success(`Respaldo creado: ${result.filename}`)
                  } else {
                    toast.error(result.error || 'Error al crear respaldo')
                  }
                } catch (error) {
                  toast.dismiss()
                  toast.error('Error al crear respaldo')
                }
              }}
              className="btn btn-primary flex-1"
            >
              <Download className="w-4 h-4" />
              Exportar Respaldo ZIP
            </button>
            <button 
              onClick={async () => {
                if (!confirm('¿Restaurar desde archivo ZIP? Los datos actuales serán reemplazados.')) return
                try {
                  toast.loading('Restaurando respaldo...')
                  const result = await window.electronAPI.backup.restoreFull()
                  toast.dismiss()
                  if (result.success) {
                    toast.success('Respaldo restaurado. La aplicación se reiniciará.')
                    setTimeout(() => {
                      window.electronAPI.restartApp?.() || window.location.reload()
                    }, 2000)
                  } else if (result.error) {
                    toast.error(result.error)
                  }
                } catch (error) {
                  toast.dismiss()
                  toast.error('Error al restaurar')
                }
              }}
              className="btn btn-secondary flex-1"
            >
              <Upload className="w-4 h-4" />
              Importar Respaldo ZIP
            </button>
          </div>

          {/* Export/Import JSON */}
          <div className="pt-4 border-t border-secondary-200 dark:border-slate-700">
            <p className="text-sm font-medium text-secondary-700 dark:text-slate-300 mb-3">
              Exportar solo datos (sin imágenes):
            </p>
            <div className="flex gap-3">
              <button 
                onClick={async () => {
                  try {
                    toast.loading('Exportando datos...')
                    const result = await window.electronAPI.backup.exportJson()
                    toast.dismiss()
                    if (result.success) {
                      toast.success(`Datos exportados: ${result.filename}`)
                    } else {
                      toast.error(result.error || 'Error al exportar')
                    }
                  } catch (error) {
                    toast.dismiss()
                    toast.error('Error al exportar')
                  }
                }}
                className="btn btn-secondary btn-sm"
              >
                <FileJson className="w-4 h-4" />
                Exportar JSON
              </button>
              <button 
                onClick={async () => {
                  if (!confirm('¿Importar datos desde JSON? Los datos existentes pueden ser afectados.')) return
                  try {
                    toast.loading('Importando datos...')
                    const result = await window.electronAPI.backup.importJson()
                    toast.dismiss()
                    if (result.success) {
                      toast.success(`Importados: ${result.imported} registros`)
                      loadDbStats()
                    } else if (result.error) {
                      toast.error(result.error)
                    }
                  } catch (error) {
                    toast.dismiss()
                    toast.error('Error al importar')
                  }
                }}
                className="btn btn-secondary btn-sm"
              >
                <FileJson className="w-4 h-4" />
                Importar JSON
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Impresión */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title flex items-center gap-2">
            <Printer className="w-5 h-5 text-primary-500" />
            Impresión
          </h2>
        </div>
        <div className="card-body space-y-4">
          <div>
            <label className="input-label">Impresora predeterminada</label>
            <input
              type="text"
              value={config.impresora_default}
              onChange={(e) => setConfig({ ...config, impresora_default: e.target.value })}
              className="input"
              placeholder="Nombre de la impresora"
            />
            <p className="text-xs text-secondary-400 mt-1">
              Deja en blanco para usar la impresora del sistema
            </p>
          </div>
        </div>
      </div>

      {/* Apariencia */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title flex items-center gap-2">
            <Moon className="w-5 h-5 text-primary-500" />
            Apariencia
          </h2>
        </div>
        <div className="card-body">
          <div>
            <label className="input-label mb-3">Tema de la aplicación</label>
            <div className="grid grid-cols-3 gap-3">
              <ThemeOption 
                value="light" 
                label="Claro" 
                icon={Sun}
                selected={config.tema === 'light'}
                onClick={() => handleThemeChange('light')}
              />
              <ThemeOption 
                value="dark" 
                label="Oscuro" 
                icon={Moon}
                selected={config.tema === 'dark'}
                onClick={() => handleThemeChange('dark')}
              />
              <ThemeOption 
                value="system" 
                label="Sistema" 
                icon={Monitor}
                selected={config.tema === 'system'}
                onClick={() => handleThemeChange('system')}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Acerca de */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Acerca de</h2>
        </div>
        <div className="card-body">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-gradient-to-br from-primary-500 to-primary-600 rounded-2xl flex items-center justify-center">
              <span className="text-3xl">📦</span>
            </div>
            <div>
              <h3 className="font-bold text-lg text-secondary-900">Sistema de Etiquetado</h3>
              <p className="text-secondary-500">Versión 1.0.0</p>
              <p className="text-sm text-secondary-400 mt-1">
                Gestión de órdenes de producción y generación de etiquetas para calzado.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Botón guardar flotante */}
      <div className="sticky bottom-6 flex justify-end">
        <button 
          onClick={handleSave}
          className="btn btn-primary shadow-lg"
          disabled={saving}
        >
          {saving ? (
            <>
              <div className="spinner w-4 h-4 mr-2" />
              Guardando...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Guardar Configuración
            </>
          )}
        </button>
      </div>
    </div>
  )
}

export default Configuracion
