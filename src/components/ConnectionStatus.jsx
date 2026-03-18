import React, { useState, useEffect, useCallback } from 'react';
import { Wifi, WifiOff, Cloud, CloudOff, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react';

// Componente indicador de estado de conexión
const ConnectionStatus = ({ showLabel = true, className = '' }) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [lastSync, setLastSync] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState('idle'); // idle, syncing, success, error

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Verificar estado inicial con ping
    checkConnection();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const checkConnection = async () => {
    try {
      // Intentar hacer un ping a un servicio conocido
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      const response = await fetch('https://www.google.com/favicon.ico', {
        mode: 'no-cors',
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      setIsOnline(true);
    } catch (error) {
      setIsOnline(navigator.onLine);
    }
  };

  // Simular sincronización (preparado para futuro backend online)
  const handleSync = useCallback(async () => {
    if (!isOnline || syncing) return;
    
    setSyncing(true);
    setSyncStatus('syncing');
    
    try {
      // Aquí iría la lógica real de sincronización con servidor
      // Por ahora solo simulamos un delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      setLastSync(new Date());
      setSyncStatus('success');
      
      // Resetear estado después de 3 segundos
      setTimeout(() => setSyncStatus('idle'), 3000);
    } catch (error) {
      setSyncStatus('error');
      setTimeout(() => setSyncStatus('idle'), 3000);
    } finally {
      setSyncing(false);
    }
  }, [isOnline, syncing]);

  const getStatusConfig = () => {
    if (!isOnline) {
      return {
        icon: WifiOff,
        color: 'text-secondary-400',
        bg: 'bg-secondary-100',
        label: 'Sin conexión',
        pulse: false
      };
    }

    switch (syncStatus) {
      case 'syncing':
        return {
          icon: RefreshCw,
          color: 'text-primary-500',
          bg: 'bg-primary-100',
          label: 'Sincronizando...',
          pulse: true,
          spin: true
        };
      case 'success':
        return {
          icon: CheckCircle,
          color: 'text-success-500',
          bg: 'bg-success-100',
          label: 'Sincronizado',
          pulse: false
        };
      case 'error':
        return {
          icon: AlertCircle,
          color: 'text-danger-500',
          bg: 'bg-danger-100',
          label: 'Error al sincronizar',
          pulse: false
        };
      default:
        return {
          icon: Wifi,
          color: 'text-success-500',
          bg: 'bg-success-100',
          label: 'Conectado',
          pulse: false
        };
    }
  };

  const config = getStatusConfig();
  const Icon = config.icon;

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button
        onClick={handleSync}
        disabled={!isOnline || syncing}
        className={`
          relative p-2 rounded-lg transition-all
          ${config.bg} ${config.color}
          ${isOnline && !syncing ? 'hover:opacity-80 cursor-pointer' : 'cursor-default'}
        `}
        title={isOnline ? 'Clic para sincronizar' : 'Sin conexión a internet'}
      >
        <Icon className={`w-4 h-4 ${config.spin ? 'animate-spin' : ''}`} />
        {config.pulse && (
          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-primary-500 rounded-full animate-ping" />
        )}
      </button>
      
      {showLabel && (
        <div className="text-xs">
          <p className={`font-medium ${config.color}`}>{config.label}</p>
          {lastSync && syncStatus === 'idle' && isOnline && (
            <p className="text-secondary-400">
              Último: {lastSync.toLocaleTimeString()}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

// Componente compacto para header
export const ConnectionStatusBadge = ({ className = '' }) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <div 
      className={`
        flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium
        ${isOnline ? 'bg-success-100 text-success-700' : 'bg-secondary-100 text-secondary-500'}
        ${className}
      `}
      title={isOnline ? 'Conectado a internet' : 'Sin conexión a internet'}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-success-500' : 'bg-secondary-400'}`} />
      {isOnline ? 'Online' : 'Offline'}
    </div>
  );
};

// Hook para usar estado de conexión
export const useConnection = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
};

export default ConnectionStatus;
