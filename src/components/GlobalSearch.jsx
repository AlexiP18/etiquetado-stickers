import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Search, X, ClipboardList, Package, Users, Building2, 
  Palette, Image, FileText, Settings, ArrowRight, Command
} from 'lucide-react';

const searchCategories = [
  { id: 'ordenes', name: 'Órdenes', icon: ClipboardList, path: '/ordenes' },
  { id: 'productos', name: 'Productos', icon: Package, path: '/productos' },
  { id: 'clientes', name: 'Clientes', icon: Users, path: '/clientes' },
  { id: 'marcas', name: 'Marcas', icon: Building2, path: '/marcas' },
  { id: 'colores', name: 'Colores', icon: Palette, path: '/colores' },
  { id: 'imagenes', name: 'Imágenes', icon: Image, path: '/imagenes' },
  { id: 'plantillas', name: 'Plantillas', icon: FileText, path: '/plantillas' },
];

const quickActions = [
  { id: 'new-orden', name: 'Nueva Orden', shortcut: 'Ctrl+N', action: 'create-orden' },
  { id: 'import-excel', name: 'Importar Excel', shortcut: 'Ctrl+I', action: 'import-excel' },
  { id: 'settings', name: 'Configuración', shortcut: 'Ctrl+,', path: '/configuracion' },
];

const GlobalSearch = ({ isOpen, onClose, onAction }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeCategory, setActiveCategory] = useState('all');
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setResults([]);
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    const searchTimeout = setTimeout(async () => {
      setLoading(true);
      try {
        const searchResults = await performSearch(query, activeCategory);
        setResults(searchResults);
        setSelectedIndex(0);
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(searchTimeout);
  }, [query, activeCategory]);

  const performSearch = async (searchQuery, category) => {
    const results = [];
    const q = searchQuery.toLowerCase();

    try {
      // Buscar en órdenes
      if (category === 'all' || category === 'ordenes') {
        const ordenes = await window.electronAPI.ordenes.getAll();
        const matches = ordenes.filter(o => 
          o.numero_orden?.toLowerCase().includes(q) ||
          o.cliente_nombre?.toLowerCase().includes(q)
        ).slice(0, 5);
        
        results.push(...matches.map(o => ({
          id: `orden-${o.id}`,
          type: 'orden',
          title: o.numero_orden,
          subtitle: o.cliente_nombre || 'Sin cliente',
          icon: ClipboardList,
          path: `/ordenes/${o.id}`
        })));
      }

      // Buscar en clientes
      if (category === 'all' || category === 'clientes') {
        const clientes = await window.electronAPI.clientes.getAll();
        const matches = clientes.filter(c => 
          c.nombre?.toLowerCase().includes(q) ||
          c.telefono?.includes(q)
        ).slice(0, 5);
        
        results.push(...matches.map(c => ({
          id: `cliente-${c.id}`,
          type: 'cliente',
          title: c.nombre,
          subtitle: c.telefono || c.email || '',
          icon: Users,
          path: `/clientes`
        })));
      }

      // Buscar en productos
      if (category === 'all' || category === 'productos') {
        const productos = await window.electronAPI.productos.getAll();
        const matches = productos.filter(p => 
          p.nombre?.toLowerCase().includes(q) ||
          p.codigo?.toLowerCase().includes(q)
        ).slice(0, 5);
        
        results.push(...matches.map(p => ({
          id: `producto-${p.id}`,
          type: 'producto',
          title: p.nombre || p.codigo,
          subtitle: p.codigo || '',
          icon: Package,
          path: `/productos`
        })));
      }

      // Buscar en marcas
      if (category === 'all' || category === 'marcas') {
        const marcas = await window.electronAPI.marcas.getAll();
        const matches = marcas.filter(m => 
          m.nombre?.toLowerCase().includes(q)
        ).slice(0, 3);
        
        results.push(...matches.map(m => ({
          id: `marca-${m.id}`,
          type: 'marca',
          title: m.nombre,
          subtitle: 'Marca',
          icon: Building2,
          path: `/marcas`
        })));
      }

      // Buscar en plantillas
      if (category === 'all' || category === 'plantillas') {
        const plantillas = await window.electronAPI.plantillas.getAll();
        const matches = plantillas.filter(p => 
          p.nombre?.toLowerCase().includes(q)
        ).slice(0, 3);
        
        results.push(...matches.map(p => ({
          id: `plantilla-${p.id}`,
          type: 'plantilla',
          title: p.nombre,
          subtitle: `${p.ancho_mm}×${p.alto_mm}mm - ${p.tipo}`,
          icon: FileText,
          path: `/editor-etiquetas/${p.id}`
        })));
      }

    } catch (error) {
      console.error('Error searching:', error);
    }

    return results;
  };

  const handleKeyDown = useCallback((e) => {
    if (!isOpen) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(i => Math.min(i + 1, results.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(i => Math.max(i - 1, 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (results[selectedIndex]) {
          handleSelect(results[selectedIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        onClose();
        break;
    }
  }, [isOpen, results, selectedIndex, onClose]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const handleSelect = (item) => {
    if (item.action) {
      onAction?.(item.action);
    } else if (item.path) {
      navigate(item.path);
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      
      <div className="flex min-h-full items-start justify-center pt-[15vh] px-4">
        <div 
          className="relative w-full max-w-2xl bg-white dark:bg-slate-800 rounded-2xl shadow-2xl overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          {/* Search Input */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-secondary-200 dark:border-slate-700">
            <Search className="w-5 h-5 text-secondary-400 dark:text-slate-400 flex-shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Buscar órdenes, clientes, productos..."
              className="flex-1 bg-transparent border-none outline-none text-lg text-secondary-900 dark:text-white placeholder-secondary-400 dark:placeholder-slate-500"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="p-1 hover:bg-secondary-100 dark:hover:bg-slate-700 rounded"
              >
                <X className="w-4 h-4 text-secondary-400 dark:text-slate-400" />
              </button>
            )}
            <kbd className="hidden sm:inline-flex px-2 py-1 text-xs bg-secondary-100 dark:bg-slate-700 text-secondary-500 dark:text-slate-400 rounded">
              ESC
            </kbd>
          </div>

          {/* Category Filter */}
          <div className="px-4 py-2 border-b border-secondary-100 dark:border-slate-700 flex gap-1 overflow-x-auto">
            <button
              onClick={() => setActiveCategory('all')}
              className={`px-3 py-1 text-sm rounded-full whitespace-nowrap transition-colors ${
                activeCategory === 'all'
                  ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400'
                  : 'text-secondary-600 dark:text-slate-400 hover:bg-secondary-100 dark:hover:bg-slate-700'
              }`}
            >
              Todo
            </button>
            {searchCategories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-1 text-sm rounded-full whitespace-nowrap transition-colors ${
                  activeCategory === cat.id
                    ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400'
                    : 'text-secondary-600 dark:text-slate-400 hover:bg-secondary-100 dark:hover:bg-slate-700'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Results */}
          <div className="max-h-[50vh] overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full" />
              </div>
            ) : query && results.length === 0 ? (
              <div className="text-center py-12 text-secondary-500 dark:text-slate-400">
                <Search className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>No se encontraron resultados para "{query}"</p>
              </div>
            ) : query && results.length > 0 ? (
              <div className="py-2">
                {results.map((item, index) => (
                  <button
                    key={item.id}
                    onClick={() => handleSelect(item)}
                    className={`w-full flex items-center gap-3 px-4 py-3 transition-colors ${
                      index === selectedIndex
                        ? 'bg-primary-50 dark:bg-primary-900/20'
                        : 'hover:bg-secondary-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    <div className={`p-2 rounded-lg ${
                      index === selectedIndex ? 'bg-primary-100 dark:bg-primary-900/30' : 'bg-secondary-100 dark:bg-slate-700'
                    }`}>
                      <item.icon className={`w-4 h-4 ${
                        index === selectedIndex ? 'text-primary-600 dark:text-primary-400' : 'text-secondary-500 dark:text-slate-400'
                      }`} />
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <p className={`font-medium truncate ${
                        index === selectedIndex ? 'text-primary-900 dark:text-primary-300' : 'text-secondary-900 dark:text-white'
                      }`}>
                        {item.title}
                      </p>
                      {item.subtitle && (
                        <p className="text-sm text-secondary-500 dark:text-slate-400 truncate">
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                    <ArrowRight className={`w-4 h-4 ${
                      index === selectedIndex ? 'text-primary-500 dark:text-primary-400' : 'text-secondary-300 dark:text-slate-500'
                    }`} />
                  </button>
                ))}
              </div>
            ) : (
              /* Quick Actions when no query */
              <div className="py-4">
                <div className="px-4 pb-2">
                  <p className="text-xs font-semibold text-secondary-400 dark:text-slate-500 uppercase tracking-wider">
                    Acciones Rápidas
                  </p>
                </div>
                {quickActions.map((action, index) => (
                  <button
                    key={action.id}
                    onClick={() => handleSelect(action)}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-secondary-50 dark:hover:bg-slate-700 transition-colors"
                  >
                    <div className="p-2 bg-secondary-100 dark:bg-slate-700 rounded-lg">
                      <Command className="w-4 h-4 text-secondary-500 dark:text-slate-400" />
                    </div>
                    <span className="flex-1 text-left font-medium text-secondary-900 dark:text-white">
                      {action.name}
                    </span>
                    <kbd className="px-2 py-1 text-xs bg-secondary-100 dark:bg-slate-700 text-secondary-500 dark:text-slate-400 rounded">
                      {action.shortcut}
                    </kbd>
                  </button>
                ))}

                <div className="px-4 py-2 mt-2">
                  <p className="text-xs font-semibold text-secondary-400 dark:text-slate-500 uppercase tracking-wider">
                    Ir a
                  </p>
                </div>
                {searchCategories.slice(0, 4).map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      navigate(cat.path);
                      onClose();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-secondary-50 dark:hover:bg-slate-700 transition-colors"
                  >
                    <div className="p-2 bg-secondary-100 dark:bg-slate-700 rounded-lg">
                      <cat.icon className="w-4 h-4 text-secondary-500 dark:text-slate-400" />
                    </div>
                    <span className="flex-1 text-left font-medium text-secondary-900 dark:text-white">
                      {cat.name}
                    </span>
                    <ArrowRight className="w-4 h-4 text-secondary-300 dark:text-slate-500" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2 border-t border-secondary-100 dark:border-slate-700 flex items-center justify-between text-xs text-secondary-400 dark:text-slate-500">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-secondary-100 dark:bg-slate-700 rounded">↑↓</kbd>
                Navegar
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-secondary-100 dark:bg-slate-700 rounded">Enter</kbd>
                Seleccionar
              </span>
            </div>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-secondary-100 dark:bg-slate-700 rounded">Ctrl</kbd>
              <kbd className="px-1.5 py-0.5 bg-secondary-100 dark:bg-slate-700 rounded">K</kbd>
              Buscar
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GlobalSearch;
