import { create } from 'zustand'

// Helper para registrar actividad
const registrarActividad = async (data) => {
  try {
    if (window.electronAPI?.historial?.registrar) {
      await window.electronAPI.historial.registrar(data)
    }
  } catch (e) {
    console.warn('Error registrando actividad:', e)
  }
}

// Store principal para órdenes
export const useOrdenesStore = create((set, get) => ({
  ordenes: [],
  ordenActual: null,
  loading: false,
  error: null,

  // Cargar todas las órdenes
  fetchOrdenes: async () => {
    set({ loading: true, error: null })
    try {
      const ordenes = await window.electronAPI.ordenes.getAll()
      set({ ordenes, loading: false })
    } catch (error) {
      set({ error: error.message, loading: false })
    }
  },

  // Obtener una orden por ID
  fetchOrdenById: async (id) => {
    set({ loading: true, error: null })
    try {
      const orden = await window.electronAPI.ordenes.getById(id)
      set({ ordenActual: orden, loading: false })
      return orden
    } catch (error) {
      set({ error: error.message, loading: false })
      return null
    }
  },

  // Crear orden
  createOrden: async (data) => {
    try {
      const nuevaOrden = await window.electronAPI.ordenes.create(data)
      set(state => ({ ordenes: [nuevaOrden, ...state.ordenes] }))
      
      // Registrar actividad
      await registrarActividad({
        entidad: 'orden',
        entidad_id: nuevaOrden.id,
        accion: 'crear',
        descripcion: `Orden ${nuevaOrden.numero_orden} creada`,
        datos_nuevos: nuevaOrden
      })
      
      return nuevaOrden
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },

  // Actualizar orden
  updateOrden: async (id, data) => {
    try {
      const ordenAnterior = get().ordenes.find(o => o.id === id)
      const ordenActualizada = await window.electronAPI.ordenes.update(id, data)
      set(state => ({
        ordenes: state.ordenes.map(o => o.id === id ? { ...o, ...ordenActualizada } : o),
        ordenActual: state.ordenActual?.id === id ? { ...state.ordenActual, ...ordenActualizada } : state.ordenActual
      }))
      
      // Registrar actividad
      const cambioEstado = ordenAnterior?.estado !== data.estado
      await registrarActividad({
        entidad: 'orden',
        entidad_id: id,
        accion: cambioEstado ? 'estado' : 'actualizar',
        descripcion: cambioEstado 
          ? `Estado cambiado de "${ordenAnterior?.estado}" a "${data.estado}"`
          : `Orden ${ordenActualizada.numero_orden || id} actualizada`,
        datos_anteriores: ordenAnterior,
        datos_nuevos: data
      })
      
      return ordenActualizada
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },

  // Eliminar orden
  deleteOrden: async (id) => {
    try {
      const ordenEliminada = get().ordenes.find(o => o.id === id)
      await window.electronAPI.ordenes.delete(id)
      set(state => ({
        ordenes: state.ordenes.filter(o => o.id !== id),
        ordenActual: state.ordenActual?.id === id ? null : state.ordenActual
      }))
      
      // Registrar actividad
      await registrarActividad({
        entidad: 'orden',
        entidad_id: id,
        accion: 'eliminar',
        descripcion: `Orden ${ordenEliminada?.numero_orden || id} eliminada`,
        datos_anteriores: ordenEliminada
      })
      
      return true
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },

  // Limpiar orden actual
  clearOrdenActual: () => set({ ordenActual: null }),
}))

// Store para productos
export const useProductosStore = create((set) => ({
  productos: [],
  loading: false,
  error: null,

  fetchProductos: async () => {
    set({ loading: true, error: null })
    try {
      const productos = await window.electronAPI.productos.getAll()
      set({ productos: productos || [], loading: false })
      return productos || []
    } catch (error) {
      set({ error: error.message, loading: false })
      return []
    }
  },

  fetchProductosByOrden: async (ordenId) => {
    set({ loading: true, error: null })
    try {
      const productos = await window.electronAPI.productos.getByOrden(ordenId)
      set({ productos, loading: false })
      return productos
    } catch (error) {
      set({ error: error.message, loading: false })
      return []
    }
  },

  createProducto: async (data) => {
    try {
      const nuevo = await window.electronAPI.productos.create(data)
      set(state => ({ productos: [...state.productos, nuevo] }))
      
      // Registrar actividad
      await registrarActividad({
        entidad: 'producto',
        entidad_id: nuevo.id,
        accion: 'crear',
        descripcion: `Producto ${nuevo.codigo} agregado`,
        datos_nuevos: nuevo
      })
      
      return nuevo
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },

  updateProducto: async (id, data) => {
    try {
      const actualizado = await window.electronAPI.productos.update(id, data)
      set(state => ({
        productos: state.productos.map(p => p.id === id ? { ...p, ...actualizado } : p)
      }))
      
      // Registrar actividad
      await registrarActividad({
        entidad: 'producto',
        entidad_id: id,
        accion: 'actualizar',
        descripcion: `Producto ${actualizado.codigo || id} actualizado`,
        datos_nuevos: data
      })
      
      return actualizado
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },

  deleteProducto: async (id) => {
    try {
      await window.electronAPI.productos.delete(id)
      set(state => ({
        productos: state.productos.filter(p => p.id !== id)
      }))
      
      // Registrar actividad
      await registrarActividad({
        entidad: 'producto',
        entidad_id: id,
        accion: 'eliminar',
        descripcion: `Producto #${id} eliminado`
      })
      
      return true
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },

  bulkCreateProductos: async (productos) => {
    try {
      const nuevos = await window.electronAPI.productos.bulkCreate(productos)
      set(state => ({ productos: [...state.productos, ...nuevos] }))
      
      // Registrar actividad
      await registrarActividad({
        entidad: 'producto',
        accion: 'importar',
        descripcion: `${nuevos.length} productos importados`
      })
      
      return nuevos
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },

  clearProductos: () => set({ productos: [] }),
}))

// Store para clientes
export const useClientesStore = create((set) => ({
  clientes: [],
  loading: false,
  error: null,

  fetchClientes: async () => {
    set({ loading: true, error: null })
    try {
      const clientes = await window.electronAPI.clientes.getAll()
      set({ clientes, loading: false })
    } catch (error) {
      set({ error: error.message, loading: false })
    }
  },

  createCliente: async (data) => {
    try {
      const nuevo = await window.electronAPI.clientes.create(data)
      set(state => ({ clientes: [...state.clientes, nuevo] }))
      return nuevo
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },

  updateCliente: async (id, data) => {
    try {
      const actualizado = await window.electronAPI.clientes.update(id, data)
      set(state => ({
        clientes: state.clientes.map(c => c.id === id ? { ...c, ...actualizado } : c)
      }))
      return actualizado
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },

  deleteCliente: async (id) => {
    try {
      await window.electronAPI.clientes.delete(id)
      set(state => ({
        clientes: state.clientes.filter(c => c.id !== id)
      }))
      return true
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },
}))

// Store para marcas
export const useMarcasStore = create((set) => ({
  marcas: [],
  loading: false,
  error: null,

  fetchMarcas: async () => {
    set({ loading: true, error: null })
    try {
      const marcas = await window.electronAPI.marcas.getAll()
      set({ marcas, loading: false })
    } catch (error) {
      set({ error: error.message, loading: false })
    }
  },

  createMarca: async (data) => {
    try {
      const nueva = await window.electronAPI.marcas.create(data)
      set(state => ({ marcas: [...state.marcas, nueva] }))
      return nueva
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },

  updateMarca: async (id, data) => {
    try {
      const actualizada = await window.electronAPI.marcas.update(id, data)
      set(state => ({
        marcas: state.marcas.map(m => m.id === id ? { ...m, ...actualizada } : m)
      }))
      return actualizada
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },

  deleteMarca: async (id) => {
    try {
      await window.electronAPI.marcas.delete(id)
      set(state => ({
        marcas: state.marcas.filter(m => m.id !== id)
      }))
      return true
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },
}))

// Store para colores
export const useColoresStore = create((set) => ({
  colores: [],
  loading: false,
  error: null,

  fetchColores: async () => {
    set({ loading: true, error: null })
    try {
      const colores = await window.electronAPI.colores.getAll()
      set({ colores, loading: false })
    } catch (error) {
      set({ error: error.message, loading: false })
    }
  },

  createColor: async (data) => {
    try {
      const nuevo = await window.electronAPI.colores.create(data)
      set(state => ({ colores: [...state.colores, nuevo] }))
      return nuevo
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },

  updateColor: async (id, data) => {
    try {
      const actualizado = await window.electronAPI.colores.update(id, data)
      set(state => ({
        colores: state.colores.map(c => c.id === id ? { ...c, ...actualizado } : c)
      }))
      return actualizado
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },

  deleteColor: async (id) => {
    try {
      await window.electronAPI.colores.delete(id)
      set(state => ({
        colores: state.colores.filter(c => c.id !== id)
      }))
      return true
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },
}))

// Store para imágenes
export const useImagenesStore = create((set) => ({
  imagenes: [],
  loading: false,
  error: null,

  fetchImagenes: async () => {
    set({ loading: true, error: null })
    try {
      const imagenes = await window.electronAPI.imagenes.getAll()
      set({ imagenes, loading: false })
    } catch (error) {
      set({ error: error.message, loading: false })
    }
  },

  createImagen: async (data) => {
    try {
      const nueva = await window.electronAPI.imagenes.create(data)
      set(state => ({ imagenes: [...state.imagenes, nueva] }))
      return nueva
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },

  updateImagen: async (id, data) => {
    try {
      const actualizada = await window.electronAPI.imagenes.update(id, data)
      set(state => ({
        imagenes: state.imagenes.map(i => i.id === id ? { ...i, ...actualizada } : i)
      }))
      return actualizada
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },

  deleteImagen: async (id) => {
    try {
      await window.electronAPI.imagenes.delete(id)
      set(state => ({
        imagenes: state.imagenes.filter(i => i.id !== id)
      }))
      return true
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },
}))

// Store para plantillas
export const usePlantillasStore = create((set) => ({
  plantillas: [],
  plantillaActual: null,
  loading: false,
  error: null,

  fetchPlantillas: async () => {
    set({ loading: true, error: null })
    try {
      const plantillasRaw = await window.electronAPI.plantillas.getAll()
      // Parsear elementos JSON
      const plantillas = plantillasRaw.map(p => ({
        ...p,
        elementos: p.config_json ? JSON.parse(p.config_json)?.elementos || [] : (p.elementos || [])
      }))
      set({ plantillas, loading: false })
    } catch (error) {
      set({ error: error.message, loading: false })
    }
  },

  fetchPlantillaById: async (id) => {
    set({ loading: true, error: null })
    try {
      const plantillaRaw = await window.electronAPI.plantillas.getById(id)
      const plantilla = {
        ...plantillaRaw,
        elementos: plantillaRaw.config_json ? JSON.parse(plantillaRaw.config_json)?.elementos || [] : (plantillaRaw.elementos || [])
      }
      set({ plantillaActual: plantilla, loading: false })
      return plantilla
    } catch (error) {
      set({ error: error.message, loading: false })
      return null
    }
  },

  createPlantilla: async (data) => {
    try {
      // Convertir elementos a config_json si es necesario
      const dataToSend = {
        ...data,
        tipo: data.tipo || 'caja',
        descripcion: data.descripcion || '',
        imagen_fondo: data.imagen_fondo || null,
        config_json: JSON.stringify({ elementos: data.elementos || [] })
      }
      const nueva = await window.electronAPI.plantillas.create(dataToSend)
      const plantilla = { ...nueva, elementos: data.elementos || [], imagen_fondo: data.imagen_fondo }
      set(state => ({ plantillas: [...state.plantillas, plantilla] }))
      return plantilla
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },

  updatePlantilla: async (id, data) => {
    try {
      // Convertir elementos a config_json
      const dataToSend = {
        ...data,
        tipo: data.tipo || 'caja',
        descripcion: data.descripcion || '',
        imagen_fondo: data.imagen_fondo || null,
        config_json: JSON.stringify({ elementos: data.elementos || [] })
      }
      const actualizada = await window.electronAPI.plantillas.update(id, dataToSend)
      const plantilla = { ...actualizada, elementos: data.elementos || [], imagen_fondo: data.imagen_fondo }
      set(state => ({
        plantillas: state.plantillas.map(p => p.id === id ? { ...p, ...plantilla } : p),
        plantillaActual: state.plantillaActual?.id === id ? { ...state.plantillaActual, ...plantilla } : state.plantillaActual
      }))
      return plantilla
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },

  deletePlantilla: async (id) => {
    try {
      await window.electronAPI.plantillas.delete(id)
      set(state => ({
        plantillas: state.plantillas.filter(p => p.id !== id)
      }))
      return true
    } catch (error) {
      set({ error: error.message })
      throw error
    }
  },

  setPlantillaActual: (plantilla) => set({ plantillaActual: plantilla }),
  clearPlantillaActual: () => set({ plantillaActual: null }),
}))

// Store para UI/App state
export const useAppStore = create((set) => ({
  sidebarOpen: true,
  modalOpen: null,
  selectedRows: [],

  toggleSidebar: () => set(state => ({ sidebarOpen: !state.sidebarOpen })),
  openModal: (modalId) => set({ modalOpen: modalId }),
  closeModal: () => set({ modalOpen: null }),
  setSelectedRows: (rows) => set({ selectedRows: rows }),
  clearSelectedRows: () => set({ selectedRows: [] }),
}))
