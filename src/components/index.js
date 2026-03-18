// Componentes principales
export { default as Layout } from './Layout';
export { default as Modal } from './Modal';

// Formularios
export { default as OrdenForm } from './OrdenForm';
export { default as ProductoForm } from './ProductoForm';

// Tablas
export { default as TablaProductos } from './TablaProductos';

// Modales especializados
export { default as ImportExcelModal } from './ImportExcelModal';
export { default as PDFPreviewModal } from './PDFPreviewModal';
export { default as ImageSelector } from './ImageSelector';
export { default as ExportModal } from './ExportModal';
export { default as ConfirmDialog } from './ConfirmDialog';

// UI Components
export { default as StatCard } from './StatCard';
export { default as GlobalSearch } from './GlobalSearch';
export { default as ActivityTimeline, RecentActivityCard, createActivity, useHistorial } from './ActivityTimeline';
export { NotificationProvider, useNotifications, NotificationDropdown } from './NotificationSystem';
export { ConnectionStatusBadge, useConnection } from './ConnectionStatus';

// Utilidades UI
export { default as Tooltip, HelpTooltip, LabelWithHelp } from './Tooltip';
export { default as ToastProvider, useToast } from './Toast';
export { ValidatedInput, useFormValidation, validationRules } from './FormValidation';
export { 
  default as Skeleton, 
  StatCardSkeleton, 
  TableRowSkeleton, 
  TableSkeleton, 
  ListSkeleton,
  FormSkeleton,
  DashboardSkeleton,
  LoadingOverlay,
  PageLoading,
  EmptyState 
} from './Skeleton';
export { 
  default as KeyboardShortcutsModal, 
  KeyboardShortcutsProvider, 
  useKeyboardShortcuts,
  keyboardShortcuts 
} from './KeyboardShortcuts';

// Previsualizaciones
export { default as EtiquetaThumbnail } from './EtiquetaThumbnail';
export { default as HoverPreview } from './HoverPreview';
