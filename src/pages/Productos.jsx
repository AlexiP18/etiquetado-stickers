import React, { useState, useEffect } from 'react';
import { 
  Package, Plus, Search, Edit2, Trash2, Image as ImageIcon,
  Filter, ChevronDown, Eye, Tag, Grid, List, RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';
import ImageSelector from '../components/ImageSelector';

// Helper function to get image source from either ruta or data_base64
const getImageSrc = (img) => {
  if (!img) return null;
  if (img.data_base64) {
    if (img.data_base64.startsWith('data:')) {
      return img.data_base64;
    }
    return `data:image/png;base64,${img.data_base64}`;
  }
  if (img.ruta) {
    return `file://${img.ruta}`;
  }
  return null;
};

function Productos() {
  const [productos, setProductos] = useState([]);
  const [marcas, setMarcas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMarca, setFilterMarca] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [showModal, setShowModal] = useState(false);
  const [showImageSelector, setShowImageSelector] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({
    nombre: '',
    codigo: '',
    marca_id: '',
    descripcion: '',
    imagen_id: null,
    imagen: null
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [productosData, marcasData] = await Promise.all([
        window.electronAPI.productos.getAll(),
        window.electronAPI.marcas.getAll()
      ]);
      
      // Transform productos to include imagen object from joined data
      const transformedProductos = (productosData || []).map(p => ({
        ...p,
        imagen: p.imagen_id ? {
          id: p.imagen_id,
          ruta: p.imagen_ruta,
          data_base64: p.imagen_data_base64,
          tipo: p.imagen_tipo
        } : null
      }));
      
      setProductos(transformedProductos);
      setMarcas(marcasData || []);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Error al cargar los datos');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingProduct(null);
    setFormData({
      nombre: '',
      codigo: '',
      marca_id: '',
      descripcion: '',
      imagen_id: null,
      imagen: null
    });
    setShowModal(true);
  };

  const handleEdit = (producto) => {
    setEditingProduct(producto);
    setFormData({
      nombre: producto.nombre || '',
      codigo: producto.codigo || '',
      marca_id: producto.marca_id || '',
      descripcion: producto.descripcion || '',
      imagen_id: producto.imagen_id || null,
      imagen: producto.imagen || null
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('¿Estás seguro de eliminar este producto?')) return;
    
    try {
      await window.electronAPI.productos.delete(id);
      toast.success('Producto eliminado');
      loadData();
    } catch (error) {
      console.error('Error:', error);
      toast.error('Error al eliminar');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const data = {
        nombre: formData.nombre,
        codigo: formData.codigo,
        marca_id: formData.marca_id || null,
        descripcion: formData.descripcion,
        imagen_id: formData.imagen_id
      };

      if (editingProduct) {
        await window.electronAPI.productos.update(editingProduct.id, data);
        toast.success('Producto actualizado');
      } else {
        await window.electronAPI.productos.create(data);
        toast.success('Producto creado');
      }
      
      setShowModal(false);
      loadData();
    } catch (error) {
      console.error('Error:', error);
      toast.error('Error al guardar');
    }
  };

  const handleImageSelect = (imagen) => {
    setFormData(prev => ({
      ...prev,
      imagen_id: imagen.id,
      imagen: imagen
    }));
  };

  const filteredProducts = productos.filter(p => {
    const matchSearch = 
      p.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.codigo?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchMarca = !filterMarca || p.marca_id === parseInt(filterMarca);
    return matchSearch && matchMarca;
  });

  const getMarcaNombre = (marcaId) => {
    const marca = marcas.find(m => m.id === marcaId);
    return marca?.nombre || 'Sin marca';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Productos</h1>
          <p className="text-secondary-500">Catálogo de modelos disponibles</p>
        </div>
        <button
          onClick={handleCreate}
          className="btn btn-primary inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Nuevo Producto
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
            <input
              type="text"
              placeholder="Buscar por nombre o código..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="input pl-10 w-full"
            />
          </div>
          
          <div className="flex items-center gap-3">
            <select
              value={filterMarca}
              onChange={e => setFilterMarca(e.target.value)}
              className="input pr-10"
            >
              <option value="">Todas las marcas</option>
              {marcas.map(m => (
                <option key={m.id} value={m.id}>{m.nombre}</option>
              ))}
            </select>
            
            <div className="flex items-center bg-secondary-100 rounded-lg p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-md transition-colors ${
                  viewMode === 'grid' 
                    ? 'bg-white shadow text-primary-600' 
                    : 'text-secondary-500 hover:text-secondary-700'
                }`}
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-md transition-colors ${
                  viewMode === 'list' 
                    ? 'bg-white shadow text-primary-600' 
                    : 'text-secondary-500 hover:text-secondary-700'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
            
            <button
              onClick={loadData}
              className="p-2 bg-secondary-100 hover:bg-secondary-200 rounded-lg transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Products Grid/List */}
      {loading ? (
        <div className="card">
          <div className="flex items-center justify-center py-12">
            <RefreshCw className="w-8 h-8 animate-spin text-primary-500" />
          </div>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="card">
          <div className="empty-state py-12">
            <Package className="empty-state-icon" />
            <p className="empty-state-title">
              {searchTerm || filterMarca ? 'Sin resultados' : 'No hay productos'}
            </p>
            <p className="empty-state-description">
              {searchTerm || filterMarca 
                ? 'Intenta con otros criterios de búsqueda'
                : 'Crea tu primer producto para comenzar'
              }
            </p>
            {!searchTerm && !filterMarca && (
              <button onClick={handleCreate} className="btn btn-primary mt-4">
                <Plus className="w-4 h-4 mr-2" />
                Crear Producto
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {filteredProducts.map(producto => (
            <div
              key={producto.id}
              className="card group hover:shadow-lg transition-all overflow-hidden"
            >
              <div className="aspect-square bg-secondary-100 relative overflow-hidden">
                {getImageSrc(producto.imagen) ? (
                  <img
                    src={getImageSrc(producto.imagen)}
                    alt={producto.nombre}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageIcon className="w-12 h-12 text-secondary-300" />
                  </div>
                )}
                
                {/* Actions overlay */}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button
                    onClick={() => handleEdit(producto)}
                    className="p-2 bg-white rounded-full hover:bg-primary-50 transition-colors"
                    title="Editar"
                  >
                    <Edit2 className="w-4 h-4 text-primary-600" />
                  </button>
                  <button
                    onClick={() => handleDelete(producto.id)}
                    className="p-2 bg-white rounded-full hover:bg-danger-50 transition-colors"
                    title="Eliminar"
                  >
                    <Trash2 className="w-4 h-4 text-danger-600" />
                  </button>
                </div>
              </div>
              
              <div className="p-3">
                <h3 className="font-semibold text-secondary-900 truncate">
                  {producto.nombre || 'Sin nombre'}
                </h3>
                <div className="flex items-center gap-2 mt-1">
                  <Tag className="w-3 h-3 text-secondary-400" />
                  <span className="text-xs text-secondary-500 truncate">
                    {producto.codigo || 'Sin código'}
                  </span>
                </div>
                <p className="text-xs text-primary-600 mt-1 truncate">
                  {getMarcaNombre(producto.marca_id)}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card divide-y divide-secondary-100">
          {filteredProducts.map(producto => (
            <div
              key={producto.id}
              className="flex items-center gap-4 p-4 hover:bg-secondary-50 transition-colors"
            >
              <div className="w-16 h-16 rounded-lg overflow-hidden bg-secondary-100 flex-shrink-0">
                {getImageSrc(producto.imagen) ? (
                  <img
                    src={getImageSrc(producto.imagen)}
                    alt={producto.nombre}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageIcon className="w-6 h-6 text-secondary-300" />
                  </div>
                )}
              </div>
              
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-secondary-900">
                  {producto.nombre || 'Sin nombre'}
                </h3>
                <div className="flex items-center gap-4 mt-1 text-sm text-secondary-500">
                  <span className="flex items-center gap-1">
                    <Tag className="w-3 h-3" />
                    {producto.codigo || 'Sin código'}
                  </span>
                  <span className="text-primary-600">
                    {getMarcaNombre(producto.marca_id)}
                  </span>
                </div>
                {producto.descripcion && (
                  <p className="text-sm text-secondary-400 mt-1 truncate">
                    {producto.descripcion}
                  </p>
                )}
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleEdit(producto)}
                  className="p-2 hover:bg-secondary-100 rounded-lg transition-colors"
                  title="Editar"
                >
                  <Edit2 className="w-4 h-4 text-secondary-500" />
                </button>
                <button
                  onClick={() => handleDelete(producto.id)}
                  className="p-2 hover:bg-danger-50 rounded-lg transition-colors"
                  title="Eliminar"
                >
                  <Trash2 className="w-4 h-4 text-danger-500" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Stats */}
      <div className="text-sm text-secondary-500 text-center">
        Mostrando {filteredProducts.length} de {productos.length} productos
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div 
            className="fixed inset-0 bg-black/50 transition-opacity"
            onClick={() => setShowModal(false)}
          />
          
          <div className="flex min-h-full items-center justify-center p-4">
            <div 
              className="relative w-full max-w-lg bg-white rounded-xl shadow-xl overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="px-6 py-4 border-b border-secondary-100">
                <h2 className="text-lg font-semibold text-secondary-900">
                  {editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
                </h2>
              </div>
              
              <form onSubmit={handleSubmit}>
                <div className="p-6 space-y-4">
                  {/* Image Preview */}
                  <div className="flex justify-center">
                    <div 
                      onClick={() => setShowImageSelector(true)}
                      className="w-32 h-32 rounded-xl border-2 border-dashed border-secondary-300 hover:border-primary-500 cursor-pointer transition-colors overflow-hidden bg-secondary-50 flex items-center justify-center group"
                    >
                      {getImageSrc(formData.imagen) ? (
                        <img
                          src={getImageSrc(formData.imagen)}
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="text-center p-2">
                          <ImageIcon className="w-8 h-8 mx-auto text-secondary-400 group-hover:text-primary-500 transition-colors" />
                          <p className="text-xs text-secondary-500 mt-1">Click para seleccionar</p>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-secondary-700 mb-1">
                        Nombre
                      </label>
                      <input
                        type="text"
                        value={formData.nombre}
                        onChange={e => setFormData(prev => ({ ...prev, nombre: e.target.value }))}
                        className="input w-full"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-secondary-700 mb-1">
                        Código
                      </label>
                      <input
                        type="text"
                        value={formData.codigo}
                        onChange={e => setFormData(prev => ({ ...prev, codigo: e.target.value }))}
                        className="input w-full"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-1">
                      Marca
                    </label>
                    <select
                      value={formData.marca_id}
                      onChange={e => setFormData(prev => ({ ...prev, marca_id: e.target.value }))}
                      className="input w-full"
                    >
                      <option value="">Seleccionar marca</option>
                      {marcas.map(m => (
                        <option key={m.id} value={m.id}>{m.nombre}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-1">
                      Descripción
                    </label>
                    <textarea
                      value={formData.descripcion}
                      onChange={e => setFormData(prev => ({ ...prev, descripcion: e.target.value }))}
                      className="input w-full"
                      rows={3}
                    />
                  </div>
                </div>
                
                <div className="px-6 py-4 bg-secondary-50 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="btn btn-secondary"
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingProduct ? 'Guardar Cambios' : 'Crear Producto'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Image Selector Modal */}
      <ImageSelector
        isOpen={showImageSelector}
        onClose={() => setShowImageSelector(false)}
        onSelect={handleImageSelect}
        currentImage={formData.imagen}
      />
    </div>
  );
}

export default Productos;
