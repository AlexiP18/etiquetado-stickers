import React, { useState, useEffect } from 'react';
import { X, Image as ImageIcon, Search, Upload, Check, Folder, Grid, List, RefreshCw } from 'lucide-react';

// Helper function to get image source from either ruta or data_base64
const getImageSrc = (img) => {
  if (!img) return null;
  if (img.data_base64) {
    // Detect image type from base64 or default to png
    const base64Data = img.data_base64;
    if (base64Data.startsWith('data:')) {
      return base64Data; // Already has data URI prefix
    }
    return `data:image/png;base64,${base64Data}`;
  }
  if (img.ruta) {
    return `file://${img.ruta}`;
  }
  return null;
};

const ImageSelector = ({ isOpen, onClose, onSelect, currentImage }) => {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadImages();
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedImage(currentImage);
  }, [currentImage]);

  const loadImages = async () => {
    setLoading(true);
    try {
      const data = await window.electronAPI.imagenes.getAll();
      setImages(data || []);
    } catch (error) {
      console.error('Error loading images:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadNew = async () => {
    setUploading(true);
    try {
      const filePath = await window.electronAPI.images.select();
      if (filePath) {
        // Create a unique code for the new image
        const codigo = `IMG_${Date.now()}`;
        const saveResult = await window.electronAPI.images.save(filePath, codigo);
        
        console.log('Save result:', saveResult);
        
        if (saveResult && saveResult.path_original) {
          // Prepare data with proper types
          const imageData = {
            nombre: codigo,
            tipo: 'original',
            ruta: String(saveResult.path_original),
          };
          
          // Only add optional fields if they have valid values
          if (saveResult.data_base64 && typeof saveResult.data_base64 === 'string') {
            imageData.data_base64 = saveResult.data_base64;
          }
          if (typeof saveResult.width === 'number' && !isNaN(saveResult.width)) {
            imageData.width = saveResult.width;
          }
          if (typeof saveResult.height === 'number' && !isNaN(saveResult.height)) {
            imageData.height = saveResult.height;
          }
          if (saveResult.hash_checksum && typeof saveResult.hash_checksum === 'string') {
            imageData.hash = saveResult.hash_checksum;
          }
          
          console.log('Creating imagen with:', imageData);
          
          // Save to database
          const newImage = await window.electronAPI.imagenes.create(imageData);
          
          // Reload images list
          await loadImages();
          
          // Auto-select the new image
          if (newImage) {
            setSelectedImage(newImage);
          }
        }
      }
    } catch (error) {
      console.error('Error uploading image:', error);
    } finally {
      setUploading(false);
    }
  };

  const handleSelect = () => {
    if (selectedImage) {
      onSelect(selectedImage);
      onClose();
    }
  };

  const filteredImages = images.filter(img => {
    const search = searchTerm.toLowerCase();
    return (
      img.nombre?.toLowerCase().includes(search) ||
      img.codigo?.toLowerCase().includes(search) ||
      img.descripcion?.toLowerCase().includes(search)
    );
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div 
          className="relative w-full max-w-4xl bg-gradient-to-b from-slate-800 to-slate-900 rounded-2xl shadow-2xl border border-slate-700/50 overflow-hidden transform transition-all"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-700/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/20 rounded-xl">
                  <ImageIcon className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Seleccionar Imagen</h2>
                  <p className="text-sm text-slate-400">Elige una imagen del catálogo o sube una nueva</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-slate-700/50 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
          </div>

          {/* Toolbar */}
          <div className="px-6 py-3 bg-slate-800/50 border-b border-slate-700/50">
            <div className="flex items-center gap-4">
              {/* Search */}
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar por nombre, código o descripción..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                />
              </div>
              
              {/* View Mode Toggle */}
              <div className="flex items-center bg-slate-900/50 rounded-lg border border-slate-600 p-1">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded-md transition-colors ${
                    viewMode === 'grid' 
                      ? 'bg-primary text-white' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Grid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 rounded-md transition-colors ${
                    viewMode === 'list' 
                      ? 'bg-primary text-white' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>

              {/* Refresh */}
              <button
                onClick={loadImages}
                disabled={loading}
                className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-slate-300 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>

              {/* Upload */}
              <button
                onClick={handleUploadNew}
                disabled={uploading}
                className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                <Upload className="w-4 h-4" />
                {uploading ? 'Subiendo...' : 'Subir Nueva'}
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="p-6 max-h-[60vh] overflow-y-auto">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <RefreshCw className="w-8 h-8 text-primary animate-spin" />
                <p className="mt-4 text-slate-400">Cargando imágenes...</p>
              </div>
            ) : filteredImages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="p-4 bg-slate-800 rounded-full mb-4">
                  <Folder className="w-12 h-12 text-slate-600" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">
                  {searchTerm ? 'Sin resultados' : 'No hay imágenes'}
                </h3>
                <p className="text-slate-400 text-center max-w-md">
                  {searchTerm 
                    ? 'No se encontraron imágenes con ese criterio de búsqueda'
                    : 'Sube la primera imagen para comenzar a usar el catálogo'
                  }
                </p>
                {!searchTerm && (
                  <button
                    onClick={handleUploadNew}
                    className="mt-4 flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg transition-colors"
                  >
                    <Upload className="w-4 h-4" />
                    Subir Primera Imagen
                  </button>
                )}
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
                {filteredImages.map((img) => (
                  <div
                    key={img.id}
                    onClick={() => setSelectedImage(img)}
                    className={`group relative aspect-square rounded-xl overflow-hidden cursor-pointer transition-all ${
                      selectedImage?.id === img.id
                        ? 'ring-4 ring-primary ring-offset-2 ring-offset-slate-900 scale-105'
                        : 'hover:ring-2 hover:ring-slate-500 hover:scale-105'
                    }`}
                  >
                    {getImageSrc(img) ? (
                      <img
                        src={getImageSrc(img)}
                        alt={img.nombre}
                        className="w-full h-full object-cover"
                        onError={e => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div 
                      className="w-full h-full bg-slate-700 flex items-center justify-center"
                      style={{ display: getImageSrc(img) ? 'none' : 'flex' }}
                    >
                      <ImageIcon className="w-8 h-8 text-slate-500" />
                    </div>
                    
                    {/* Selection indicator */}
                    {selectedImage?.id === img.id && (
                      <div className="absolute top-2 right-2 p-1 bg-primary rounded-full">
                        <Check className="w-4 h-4 text-white" />
                      </div>
                    )}
                    
                    {/* Hover overlay */}
                    <div className={`absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent transition-opacity ${
                      selectedImage?.id === img.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    }`}>
                      <div className="absolute bottom-0 left-0 right-0 p-2">
                        <p className="text-white text-xs font-medium truncate">{img.nombre || img.codigo}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {filteredImages.map((img) => (
                  <div
                    key={img.id}
                    onClick={() => setSelectedImage(img)}
                    className={`flex items-center gap-4 p-3 rounded-xl cursor-pointer transition-all ${
                      selectedImage?.id === img.id
                        ? 'bg-primary/20 ring-2 ring-primary'
                        : 'bg-slate-800/50 hover:bg-slate-700/50'
                    }`}
                  >
                    <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-slate-700">
                      {getImageSrc(img) ? (
                        <img
                          src={getImageSrc(img)}
                          alt={img.nombre}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ImageIcon className="w-6 h-6 text-slate-500" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-medium truncate">{img.nombre || 'Sin nombre'}</p>
                      <p className="text-slate-400 text-sm truncate">{img.codigo || 'Sin código'}</p>
                      {img.descripcion && (
                        <p className="text-slate-500 text-xs truncate mt-1">{img.descripcion}</p>
                      )}
                    </div>
                    {selectedImage?.id === img.id && (
                      <div className="p-2 bg-primary rounded-full">
                        <Check className="w-4 h-4 text-white" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-slate-800/50 border-t border-slate-700/50">
            <div className="flex items-center justify-between">
              <div className="text-sm text-slate-400">
                {filteredImages.length} imagen{filteredImages.length !== 1 ? 'es' : ''} disponible{filteredImages.length !== 1 ? 's' : ''}
                {selectedImage && (
                  <span className="ml-2 text-primary">
                    • Seleccionada: {selectedImage.nombre || selectedImage.codigo}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSelect}
                  disabled={!selectedImage}
                  className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Check className="w-4 h-4" />
                  Seleccionar
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageSelector;
