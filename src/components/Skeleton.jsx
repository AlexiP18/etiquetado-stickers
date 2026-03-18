import React from 'react'

/**
 * Componente Skeleton para estados de carga
 */
export const Skeleton = ({ className = '', variant = 'text', width, height, rounded = 'rounded' }) => {
  const baseClasses = 'animate-pulse bg-secondary-200 dark:bg-slate-700'
  
  const variantClasses = {
    text: `h-4 ${rounded}`,
    title: `h-6 ${rounded}`,
    avatar: 'rounded-full',
    card: `${rounded}-xl`,
    button: `h-10 ${rounded}-xl`,
    input: `h-11 ${rounded}-xl`,
  }

  const style = {}
  if (width) style.width = typeof width === 'number' ? `${width}px` : width
  if (height) style.height = typeof height === 'number' ? `${height}px` : height

  return (
    <div 
      className={`${baseClasses} ${variantClasses[variant] || ''} ${className}`}
      style={style}
    />
  )
}

/**
 * Skeleton para tarjetas de estadísticas
 */
export const StatCardSkeleton = () => (
  <div className="card p-6">
    <div className="flex items-center gap-4">
      <Skeleton variant="avatar" width={48} height={48} />
      <div className="flex-1 space-y-2">
        <Skeleton width="60%" height={16} />
        <Skeleton width="40%" height={24} />
      </div>
    </div>
  </div>
)

/**
 * Skeleton para filas de tabla
 */
export const TableRowSkeleton = ({ columns = 5 }) => (
  <tr>
    {Array.from({ length: columns }).map((_, i) => (
      <td key={i} className="px-4 py-3">
        <Skeleton width={i === 0 ? '80%' : '60%'} />
      </td>
    ))}
  </tr>
)

/**
 * Skeleton para tablas completas
 */
export const TableSkeleton = ({ rows = 5, columns = 5 }) => (
  <div className="card overflow-hidden">
    {/* Header */}
    <div className="bg-secondary-50 dark:bg-slate-800 px-4 py-3 border-b border-secondary-200 dark:border-slate-700">
      <div className="flex gap-4">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} width={100} height={16} />
        ))}
      </div>
    </div>
    {/* Rows */}
    <div className="divide-y divide-secondary-100 dark:divide-slate-700">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4 px-4 py-3">
          {Array.from({ length: columns }).map((_, j) => (
            <Skeleton key={j} width={j === 0 ? '120px' : '80px'} />
          ))}
        </div>
      ))}
    </div>
  </div>
)

/**
 * Skeleton para lista de items
 */
export const ListSkeleton = ({ items = 5 }) => (
  <div className="space-y-3">
    {Array.from({ length: items }).map((_, i) => (
      <div key={i} className="flex items-center gap-3 p-3 bg-white dark:bg-slate-800 rounded-xl">
        <Skeleton variant="avatar" width={40} height={40} />
        <div className="flex-1 space-y-2">
          <Skeleton width="70%" height={14} />
          <Skeleton width="40%" height={12} />
        </div>
      </div>
    ))}
  </div>
)

/**
 * Skeleton para formularios
 */
export const FormSkeleton = ({ fields = 4 }) => (
  <div className="space-y-6">
    {Array.from({ length: fields }).map((_, i) => (
      <div key={i} className="space-y-2">
        <Skeleton width={100} height={14} />
        <Skeleton variant="input" className="w-full" />
      </div>
    ))}
    <div className="flex gap-3 justify-end pt-4">
      <Skeleton variant="button" width={100} />
      <Skeleton variant="button" width={120} />
    </div>
  </div>
)

/**
 * Skeleton para página Dashboard
 */
export const DashboardSkeleton = () => (
  <div className="space-y-6">
    {/* Stats */}
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <StatCardSkeleton key={i} />
      ))}
    </div>
    
    {/* Main content */}
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        <TableSkeleton rows={5} columns={4} />
      </div>
      <div>
        <ListSkeleton items={4} />
      </div>
    </div>
  </div>
)

/**
 * Loading overlay para secciones
 */
export const LoadingOverlay = ({ message = 'Cargando...' }) => (
  <div className="absolute inset-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm flex items-center justify-center z-10 rounded-xl">
    <div className="text-center">
      <div className="w-10 h-10 border-4 border-primary-200 dark:border-primary-900 border-t-primary-500 rounded-full animate-spin mx-auto mb-3" />
      <p className="text-sm text-secondary-600 dark:text-slate-400">{message}</p>
    </div>
  </div>
)

/**
 * Full page loading
 */
export const PageLoading = ({ message = 'Cargando...' }) => (
  <div className="min-h-[400px] flex items-center justify-center">
    <div className="text-center">
      <div className="w-12 h-12 border-4 border-primary-200 dark:border-primary-900 border-t-primary-500 rounded-full animate-spin mx-auto mb-4" />
      <p className="text-secondary-600 dark:text-slate-400">{message}</p>
    </div>
  </div>
)

/**
 * Empty state
 */
export const EmptyState = ({ 
  icon: Icon, 
  title, 
  description, 
  action,
  actionText,
  className = ''
}) => (
  <div className={`text-center py-12 ${className}`}>
    {Icon && (
      <div className="w-16 h-16 bg-secondary-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
        <Icon className="w-8 h-8 text-secondary-400 dark:text-slate-500" />
      </div>
    )}
    <h3 className="text-lg font-medium text-secondary-900 dark:text-white mb-2">
      {title}
    </h3>
    {description && (
      <p className="text-secondary-500 dark:text-slate-400 mb-6 max-w-md mx-auto">
        {description}
      </p>
    )}
    {action && (
      <button onClick={action} className="btn btn-primary">
        {actionText}
      </button>
    )}
  </div>
)

export default Skeleton
