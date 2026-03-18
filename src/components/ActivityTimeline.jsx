import React, { useState, useEffect, useCallback } from 'react';
import { 
  Clock, CheckCircle, AlertCircle, Package, Printer, 
  FileText, Edit, Trash2, Plus, Download, Upload, RefreshCw
} from 'lucide-react';

const activityIcons = {
  crear: { icon: Plus, color: 'text-success-600', bg: 'bg-success-100' },
  actualizar: { icon: Edit, color: 'text-primary-600', bg: 'bg-primary-100' },
  eliminar: { icon: Trash2, color: 'text-danger-600', bg: 'bg-danger-100' },
  estado: { icon: AlertCircle, color: 'text-warning-600', bg: 'bg-warning-100' },
  imprimir: { icon: Printer, color: 'text-purple-600', bg: 'bg-purple-100' },
  exportar: { icon: Download, color: 'text-blue-600', bg: 'bg-blue-100' },
  importar: { icon: Upload, color: 'text-orange-600', bg: 'bg-orange-100' },
  // Aliases para compatibilidad
  created: { icon: Plus, color: 'text-success-600', bg: 'bg-success-100' },
  updated: { icon: Edit, color: 'text-primary-600', bg: 'bg-primary-100' },
  deleted: { icon: Trash2, color: 'text-danger-600', bg: 'bg-danger-100' },
  completed: { icon: CheckCircle, color: 'text-success-600', bg: 'bg-success-100' },
  printed: { icon: Printer, color: 'text-purple-600', bg: 'bg-purple-100' },
  exported: { icon: Download, color: 'text-blue-600', bg: 'bg-blue-100' },
  imported: { icon: Upload, color: 'text-orange-600', bg: 'bg-orange-100' },
  product_added: { icon: Package, color: 'text-primary-600', bg: 'bg-primary-100' },
  status_changed: { icon: AlertCircle, color: 'text-warning-600', bg: 'bg-warning-100' },
};

const ActivityTimeline = ({ activities = [], maxItems = 10, ordenId = null, autoLoad = false }) => {
  const [loadedActivities, setLoadedActivities] = useState([]);
  const [loading, setLoading] = useState(false);

  // Cargar actividades desde la base de datos
  const loadActivities = useCallback(async () => {
    if (!autoLoad || !window.electronAPI?.historial) return;
    
    setLoading(true);
    try {
      let result;
      if (ordenId) {
        result = await window.electronAPI.historial.getByOrden(ordenId, maxItems);
      } else {
        result = await window.electronAPI.historial.getAll(null, null, maxItems);
      }
      
      // Transformar datos de la BD al formato del componente
      const transformed = (result || []).map(item => ({
        id: item.id,
        type: item.accion,
        title: item.descripcion,
        description: item.entidad ? `${item.entidad}${item.entidad_id ? ` #${item.entidad_id}` : ''}` : '',
        timestamp: item.created_at,
        metadata: item.datos_nuevos ? (typeof item.datos_nuevos === 'string' ? JSON.parse(item.datos_nuevos) : item.datos_nuevos) : null
      }));
      
      setLoadedActivities(transformed);
    } catch (error) {
      console.error('Error loading activities:', error);
    } finally {
      setLoading(false);
    }
  }, [ordenId, maxItems, autoLoad]);

  useEffect(() => {
    if (autoLoad) {
      loadActivities();
    }
  }, [loadActivities, autoLoad]);

  // Usar actividades pasadas como prop o las cargadas de la BD
  const displayActivities = (activities.length > 0 ? activities : loadedActivities).slice(0, maxItems);

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="spinner text-primary-500 w-6 h-6 mx-auto" />
        <p className="text-sm text-secondary-400 mt-2">Cargando actividad...</p>
      </div>
    );
  }

  if (displayActivities.length === 0) {
    return (
      <div className="text-center py-8 text-secondary-400">
        <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No hay actividad reciente</p>
        {autoLoad && (
          <button 
            onClick={loadActivities}
            className="mt-3 text-xs text-primary-500 hover:text-primary-600 flex items-center justify-center gap-1 mx-auto"
          >
            <RefreshCw className="w-3 h-3" />
            Actualizar
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Refresh button */}
      {autoLoad && (
        <button 
          onClick={loadActivities}
          className="absolute -top-1 right-0 p-1 text-secondary-400 hover:text-secondary-600 rounded"
          title="Actualizar"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      )}
      
      {/* Timeline line */}
      <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-secondary-200" />

      <div className="space-y-4">
        {displayActivities.map((activity, index) => {
          const config = activityIcons[activity.type] || activityIcons.updated;
          const Icon = config.icon;

          return (
            <div key={activity.id || index} className="relative flex items-start gap-4 pl-2">
              {/* Icon */}
              <div className={`relative z-10 p-2 ${config.bg} rounded-full`}>
                <Icon className={`w-4 h-4 ${config.color}`} />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0 pb-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-secondary-900">
                    {activity.title}
                  </p>
                  <time className="text-xs text-secondary-400 flex-shrink-0">
                    {formatRelativeTime(activity.timestamp)}
                  </time>
                </div>
                {activity.description && (
                  <p className="text-sm text-secondary-500 mt-0.5">
                    {activity.description}
                  </p>
                )}
                {activity.metadata && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {Object.entries(activity.metadata).map(([key, value]) => (
                      <span 
                        key={key}
                        className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-secondary-100 text-secondary-600"
                      >
                        {key}: {value}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Helper para formatear tiempo relativo
const formatRelativeTime = (timestamp) => {
  if (!timestamp) return '';
  
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now - date;
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSeconds < 60) return 'Ahora mismo';
  if (diffMinutes < 60) return `Hace ${diffMinutes}m`;
  if (diffHours < 24) return `Hace ${diffHours}h`;
  if (diffDays < 7) return `Hace ${diffDays}d`;
  
  return date.toLocaleDateString('es-EC', { 
    day: 'numeric', 
    month: 'short' 
  });
};

// Componente de tarjeta de actividad reciente para dashboard
export const RecentActivityCard = ({ activities = [], title = "Actividad Reciente", ordenId = null, autoLoad = true }) => {
  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title flex items-center gap-2">
          <Clock className="w-5 h-5 text-primary-500" />
          {title}
        </h3>
      </div>
      <div className="card-body">
        <ActivityTimeline activities={activities} maxItems={5} ordenId={ordenId} autoLoad={autoLoad} />
      </div>
    </div>
  );
};

// Hook para usar el historial desde cualquier componente
export const useHistorial = (ordenId = null, limit = 20) => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!window.electronAPI?.historial) return;
    
    setLoading(true);
    try {
      let result;
      if (ordenId) {
        result = await window.electronAPI.historial.getByOrden(ordenId, limit);
      } else {
        result = await window.electronAPI.historial.getAll(null, null, limit);
      }
      setActivities(result || []);
    } catch (error) {
      console.error('Error loading historial:', error);
    } finally {
      setLoading(false);
    }
  }, [ordenId, limit]);

  const registrar = useCallback(async (data) => {
    if (!window.electronAPI?.historial) return;
    
    try {
      await window.electronAPI.historial.registrar(data);
      await load(); // Recargar
    } catch (error) {
      console.error('Error registering activity:', error);
    }
  }, [load]);

  useEffect(() => {
    load();
  }, [load]);

  return { activities, loading, reload: load, registrar };
};

// Helper para crear actividades desde eventos
export const createActivity = (type, title, description = '', metadata = {}) => ({
  id: Date.now(),
  type,
  title,
  description,
  metadata,
  timestamp: new Date().toISOString(),
});

export default ActivityTimeline;
