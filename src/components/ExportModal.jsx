import React, { useState } from 'react';
import { X, FileSpreadsheet, Download, Check, FileText, Calendar, Filter } from 'lucide-react';
import toast from 'react-hot-toast';

const ExportModal = ({ isOpen, onClose, data, columns, filename = 'export' }) => {
  const [exportFormat, setExportFormat] = useState('xlsx');
  const [selectedColumns, setSelectedColumns] = useState(columns.map(c => c.key));
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [exporting, setExporting] = useState(false);

  const toggleColumn = (key) => {
    setSelectedColumns(prev => 
      prev.includes(key) 
        ? prev.filter(k => k !== key)
        : [...prev, key]
    );
  };

  const selectAllColumns = () => {
    setSelectedColumns(columns.map(c => c.key));
  };

  const deselectAllColumns = () => {
    setSelectedColumns([]);
  };

  const handleExport = async () => {
    if (selectedColumns.length === 0) {
      toast.error('Selecciona al menos una columna');
      return;
    }

    setExporting(true);
    try {
      // Filtrar datos por columnas seleccionadas
      const filteredData = data.map(row => {
        const filteredRow = {};
        selectedColumns.forEach(key => {
          filteredRow[key] = row[key];
        });
        return filteredRow;
      });

      // Filtrar por rango de fechas si aplica
      let finalData = filteredData;
      if (dateRange.start || dateRange.end) {
        finalData = filteredData.filter(row => {
          if (!row.fecha && !row.created_at) return true;
          const rowDate = new Date(row.fecha || row.created_at);
          if (dateRange.start && rowDate < new Date(dateRange.start)) return false;
          if (dateRange.end && rowDate > new Date(dateRange.end)) return false;
          return true;
        });
      }

      const result = await window.electronAPI.excel.export(
        finalData, 
        `${filename}_${new Date().toISOString().split('T')[0]}.${exportFormat}`
      );

      if (result) {
        toast.success(`Archivo exportado: ${finalData.length} registros`);
        onClose();
      }
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Error al exportar');
    } finally {
      setExporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      <div className="flex min-h-full items-center justify-center p-4">
        <div 
          className="relative w-full max-w-lg bg-white rounded-2xl shadow-xl overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-secondary-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary-100 rounded-xl">
                <Download className="w-5 h-5 text-primary-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-secondary-900">Exportar Datos</h2>
                <p className="text-sm text-secondary-500">{data.length} registros disponibles</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-secondary-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-secondary-400" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Format Selection */}
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-2">
                Formato de archivo
              </label>
              <div className="flex gap-3">
                <button
                  onClick={() => setExportFormat('xlsx')}
                  className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border-2 transition-all ${
                    exportFormat === 'xlsx'
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-secondary-200 hover:border-secondary-300'
                  }`}
                >
                  <FileSpreadsheet className="w-5 h-5" />
                  <span className="font-medium">Excel (.xlsx)</span>
                </button>
                <button
                  onClick={() => setExportFormat('csv')}
                  className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border-2 transition-all ${
                    exportFormat === 'csv'
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-secondary-200 hover:border-secondary-300'
                  }`}
                >
                  <FileText className="w-5 h-5" />
                  <span className="font-medium">CSV (.csv)</span>
                </button>
              </div>
            </div>

            {/* Date Range */}
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-2">
                <Calendar className="w-4 h-4 inline mr-1" />
                Rango de fechas (opcional)
              </label>
              <div className="flex gap-3">
                <div className="flex-1">
                  <input
                    type="date"
                    value={dateRange.start}
                    onChange={e => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                    className="input w-full"
                    placeholder="Desde"
                  />
                </div>
                <div className="flex-1">
                  <input
                    type="date"
                    value={dateRange.end}
                    onChange={e => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                    className="input w-full"
                    placeholder="Hasta"
                  />
                </div>
              </div>
            </div>

            {/* Column Selection */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-secondary-700">
                  <Filter className="w-4 h-4 inline mr-1" />
                  Columnas a exportar
                </label>
                <div className="flex gap-2">
                  <button
                    onClick={selectAllColumns}
                    className="text-xs text-primary-600 hover:text-primary-700"
                  >
                    Todas
                  </button>
                  <span className="text-secondary-300">|</span>
                  <button
                    onClick={deselectAllColumns}
                    className="text-xs text-secondary-500 hover:text-secondary-700"
                  >
                    Ninguna
                  </button>
                </div>
              </div>
              <div className="max-h-48 overflow-y-auto border border-secondary-200 rounded-xl p-2 space-y-1">
                {columns.map(col => (
                  <label
                    key={col.key}
                    className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors ${
                      selectedColumns.includes(col.key)
                        ? 'bg-primary-50'
                        : 'hover:bg-secondary-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedColumns.includes(col.key)}
                      onChange={() => toggleColumn(col.key)}
                      className="w-4 h-4 rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className={`text-sm ${
                      selectedColumns.includes(col.key) 
                        ? 'text-primary-700 font-medium' 
                        : 'text-secondary-600'
                    }`}>
                      {col.label}
                    </span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-secondary-500 mt-1">
                {selectedColumns.length} de {columns.length} columnas seleccionadas
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-secondary-50 flex items-center justify-end gap-3">
            <button
              onClick={onClose}
              className="btn btn-secondary"
            >
              Cancelar
            </button>
            <button
              onClick={handleExport}
              disabled={exporting || selectedColumns.length === 0}
              className="btn btn-primary"
            >
              {exporting ? (
                <>
                  <span className="animate-spin">⏳</span>
                  Exportando...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Exportar
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExportModal;
