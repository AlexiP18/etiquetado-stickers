import React from 'react';
import { AlertTriangle, Trash2, Info, CheckCircle, X, Loader2 } from 'lucide-react';

const iconMap = {
  danger: { icon: Trash2, bgColor: 'bg-danger-100 dark:bg-red-900/30', iconColor: 'text-danger-600 dark:text-red-400' },
  warning: { icon: AlertTriangle, bgColor: 'bg-warning-100 dark:bg-yellow-900/30', iconColor: 'text-warning-600 dark:text-yellow-400' },
  info: { icon: Info, bgColor: 'bg-primary-100 dark:bg-blue-900/30', iconColor: 'text-primary-600 dark:text-blue-400' },
  success: { icon: CheckCircle, bgColor: 'bg-success-100 dark:bg-green-900/30', iconColor: 'text-success-600 dark:text-green-400' },
};

const ConfirmDialog = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title = '¿Estás seguro?',
  message = 'Esta acción no se puede deshacer.',
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  type = 'danger',
  loading = false
}) => {
  if (!isOpen) return null;

  const { icon: Icon, bgColor, iconColor } = iconMap[type] || iconMap.danger;

  const handleConfirm = async () => {
    await onConfirm();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      <div className="flex min-h-full items-center justify-center p-4">
        <div 
          className="relative w-full max-w-md bg-white dark:bg-slate-800 rounded-2xl shadow-xl overflow-hidden transform transition-all animate-scale-in"
          onClick={e => e.stopPropagation()}
        >
          <div className="p-6">
            <div className="flex items-start gap-4">
              <div className={`p-3 ${bgColor} rounded-xl flex-shrink-0`}>
                <Icon className={`w-6 h-6 ${iconColor}`} />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-semibold text-secondary-900 dark:text-white">
                  {title}
                </h3>
                <p className="mt-2 text-sm text-secondary-600 dark:text-slate-400">
                  {message}
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-1 hover:bg-secondary-100 dark:hover:bg-slate-700 rounded-lg transition-colors flex-shrink-0"
              >
                <X className="w-5 h-5 text-secondary-400 dark:text-slate-500" />
              </button>
            </div>
          </div>
          
          <div className="px-6 py-4 bg-secondary-50 dark:bg-slate-700/50 flex items-center justify-end gap-3">
            <button
              onClick={onClose}
              disabled={loading}
              className="btn btn-secondary"
            >
              {cancelText}
            </button>
            <button
              onClick={handleConfirm}
              disabled={loading}
              className={`btn ${type === 'danger' ? 'btn-danger' : type === 'success' ? 'btn-success' : 'btn-primary'} flex items-center gap-2`}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Procesando...
                </>
              ) : (
                confirmText
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
