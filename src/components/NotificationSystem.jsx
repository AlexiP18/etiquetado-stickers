import React, { useState, useEffect, createContext, useContext } from 'react';
import { X, CheckCircle, AlertTriangle, Info, AlertCircle, Bell } from 'lucide-react';

// Context para notificaciones
const NotificationContext = createContext(null);

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);

  const addNotification = (notification) => {
    const id = Date.now();
    const newNotification = {
      id,
      ...notification,
      timestamp: new Date(),
    };
    
    setNotifications(prev => [newNotification, ...prev]);
    
    // Auto-dismiss después de 5 segundos si no es persistente
    if (!notification.persistent) {
      setTimeout(() => {
        dismissNotification(id);
      }, notification.duration || 5000);
    }
    
    return id;
  };

  const dismissNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const clearAll = () => {
    setNotifications([]);
  };

  // Helper functions
  const notify = {
    success: (message, options = {}) => 
      addNotification({ type: 'success', message, ...options }),
    error: (message, options = {}) => 
      addNotification({ type: 'error', message, ...options }),
    warning: (message, options = {}) => 
      addNotification({ type: 'warning', message, ...options }),
    info: (message, options = {}) => 
      addNotification({ type: 'info', message, ...options }),
  };

  return (
    <NotificationContext.Provider value={{ notifications, notify, dismissNotification, clearAll }}>
      {children}
      <NotificationContainer 
        notifications={notifications} 
        onDismiss={dismissNotification} 
      />
    </NotificationContext.Provider>
  );
};

const NotificationContainer = ({ notifications, onDismiss }) => {
  if (notifications.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm w-full">
      {notifications.slice(0, 5).map((notification) => (
        <NotificationItem 
          key={notification.id} 
          notification={notification}
          onDismiss={() => onDismiss(notification.id)}
        />
      ))}
    </div>
  );
};

const NotificationItem = ({ notification, onDismiss }) => {
  const [isExiting, setIsExiting] = useState(false);

  const handleDismiss = () => {
    setIsExiting(true);
    setTimeout(onDismiss, 200);
  };

  const icons = {
    success: { icon: CheckCircle, bgColor: 'bg-success-100', iconColor: 'text-success-600', borderColor: 'border-success-200' },
    error: { icon: AlertCircle, bgColor: 'bg-danger-100', iconColor: 'text-danger-600', borderColor: 'border-danger-200' },
    warning: { icon: AlertTriangle, bgColor: 'bg-warning-100', iconColor: 'text-warning-600', borderColor: 'border-warning-200' },
    info: { icon: Info, bgColor: 'bg-primary-100', iconColor: 'text-primary-600', borderColor: 'border-primary-200' },
  };

  const config = icons[notification.type] || icons.info;
  const Icon = config.icon;

  return (
    <div 
      className={`
        bg-white rounded-xl shadow-lg border ${config.borderColor} p-4
        transform transition-all duration-200
        ${isExiting ? 'opacity-0 translate-x-full' : 'opacity-100 translate-x-0'}
        animate-slide-in
      `}
    >
      <div className="flex items-start gap-3">
        <div className={`p-2 ${config.bgColor} rounded-lg flex-shrink-0`}>
          <Icon className={`w-4 h-4 ${config.iconColor}`} />
        </div>
        <div className="flex-1 min-w-0">
          {notification.title && (
            <p className="font-semibold text-secondary-900 text-sm">
              {notification.title}
            </p>
          )}
          <p className="text-sm text-secondary-600">
            {notification.message}
          </p>
          {notification.action && (
            <button 
              onClick={notification.action.onClick}
              className="mt-2 text-sm font-medium text-primary-600 hover:text-primary-700"
            >
              {notification.action.label}
            </button>
          )}
        </div>
        <button
          onClick={handleDismiss}
          className="p-1 hover:bg-secondary-100 rounded-lg transition-colors flex-shrink-0"
        >
          <X className="w-4 h-4 text-secondary-400" />
        </button>
      </div>
    </div>
  );
};

// Componente de dropdown de notificaciones para el header
export const NotificationDropdown = ({ notifications = [], onClear }) => {
  const [isOpen, setIsOpen] = useState(false);
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 hover:bg-secondary-100 rounded-xl text-secondary-500 transition-colors relative"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-danger-500 text-white text-xs rounded-full flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-secondary-200 z-50 overflow-hidden">
            <div className="px-4 py-3 border-b border-secondary-100 flex items-center justify-between">
              <h3 className="font-semibold text-secondary-900">Notificaciones</h3>
              {notifications.length > 0 && (
                <button 
                  onClick={onClear}
                  className="text-xs text-primary-600 hover:text-primary-700"
                >
                  Limpiar todo
                </button>
              )}
            </div>
            
            <div className="max-h-96 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="px-4 py-8 text-center text-secondary-400">
                  <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No hay notificaciones</p>
                </div>
              ) : (
                notifications.map(n => (
                  <div 
                    key={n.id}
                    className={`px-4 py-3 border-b border-secondary-50 hover:bg-secondary-50 ${
                      !n.read ? 'bg-primary-50/50' : ''
                    }`}
                  >
                    <p className="text-sm text-secondary-900">{n.message}</p>
                    <p className="text-xs text-secondary-400 mt-1">
                      {new Date(n.timestamp).toLocaleString()}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default NotificationProvider;
