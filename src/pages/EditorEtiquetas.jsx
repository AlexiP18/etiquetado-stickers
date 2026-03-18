import React, { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { 
  Save, ArrowLeft, Type, Image as ImageIcon, Square, Circle, 
  Minus, Trash2, Copy, Layers, ZoomIn, ZoomOut, Download,
  AlignLeft, AlignCenter, AlignRight, Bold, Italic, Underline,
  Move, RotateCcw, Grid
} from 'lucide-react'
import { usePlantillasStore, useImagenesStore } from '../stores'
import toast from 'react-hot-toast'
import Modal from '../components/Modal'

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

// Importar Fabric.js (se cargará desde CDN en index.html)
const fabric = window.fabric

function EditorEtiquetas() {
  const { id } = useParams()
  const navigate = useNavigate()
  const canvasRef = useRef(null)
  const fabricRef = useRef(null)
  
  const { plantillas, fetchPlantillas, updatePlantilla, loading: loadingPlantillas } = usePlantillasStore()
  const { imagenes, fetchImagenes } = useImagenesStore()
  
  const [plantilla, setPlantilla] = useState(null)
  const [notFound, setNotFound] = useState(false)
  const [fabricReady, setFabricReady] = useState(!!window.fabric)
  const [selectedObject, setSelectedObject] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [showGrid, setShowGrid] = useState(true)
  const [showImagesModal, setShowImagesModal] = useState(false)
  const [history, setHistory] = useState([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  
  // Configuración de cuadrícula
  const [gridSize, setGridSize] = useState(5) // Tamaño de celda en mm
  const [gridMode, setGridMode] = useState('normal') // 'normal' | 'select'
  const [selectedCells, setSelectedCells] = useState([])
  const [isSelecting, setIsSelecting] = useState(false)
  const [selectionStart, setSelectionStart] = useState(null)
  
  // Configuración de bordes para la selección
  const [borderVisible, setBorderVisible] = useState(true)
  const [borderWidth, setBorderWidth] = useState(1)
  const [borderColor, setBorderColor] = useState('#000000')
  
  // Sistema de capas
  const [activeLayer, setActiveLayer] = useState('elementos') // 'elementos' | 'variables'
  
  // Variables dinámicas disponibles
  const variables = [
    { key: '{{marca}}', label: 'Marca' },
    { key: '{{modelo}}', label: 'Modelo' },
    { key: '{{color}}', label: 'Color' },
    { key: '{{talla}}', label: 'Talla' },
    { key: '{{codigo}}', label: 'Código' },
    { key: '{{fecha}}', label: 'Fecha' },
    { key: '{{cliente}}', label: 'Cliente' },
    { key: '{{orden}}', label: 'Número de Orden' }
  ]

  useEffect(() => {
    fetchPlantillas()
    fetchImagenes()
    
    // Verificar que Fabric.js esté cargado
    if (!window.fabric) {
      const checkFabric = setInterval(() => {
        if (window.fabric) {
          setFabricReady(true)
          clearInterval(checkFabric)
        }
      }, 100)
      
      // Timeout después de 5 segundos
      setTimeout(() => {
        clearInterval(checkFabric)
        if (!window.fabric) {
          console.error('Fabric.js no pudo cargarse')
        }
      }, 5000)
    }
  }, [])

  useEffect(() => {
    const found = plantillas.find(p => p.id === parseInt(id))
    if (found) {
      setPlantilla(found)
      setNotFound(false)
    } else if (!loadingPlantillas && plantillas.length > 0 && id) {
      // Si ya cargaron las plantillas y no se encontró la plantilla, marcar como no encontrada
      setNotFound(true)
    } else if (!id) {
      // Si no hay ID, redirigir a la lista de plantillas
      setNotFound(true)
    }
  }, [plantillas, id, loadingPlantillas])

  // Inicializar canvas cuando se carga la plantilla
  useEffect(() => {
    if (!plantilla || !canvasRef.current || fabricRef.current || !fabricReady) return
    
    const fabric = window.fabric
    if (!fabric) {
      console.error('Fabric.js no está disponible')
      return
    }

    // Escala para visualización (1mm = 3px aprox)
    const scale = 3
    const canvasWidth = plantilla.ancho_mm * scale
    const canvasHeight = plantilla.alto_mm * scale

    const canvas = new fabric.Canvas(canvasRef.current, {
      width: canvasWidth,
      height: canvasHeight,
      backgroundColor: '#ffffff',
      selection: true,
      preserveObjectStacking: true
    })

    fabricRef.current = canvas

    // Si tiene imagen de fondo, cargarla primero
    if (plantilla.imagen_fondo) {
      fabric.Image.fromURL(plantilla.imagen_fondo, (img) => {
        // Escalar la imagen para que encaje en el canvas
        const scaleX = canvasWidth / img.width
        const scaleY = canvasHeight / img.height
        
        img.set({
          left: 0,
          top: 0,
          scaleX: scaleX,
          scaleY: scaleY,
          selectable: false,
          evented: false,
          excludeFromExport: false,
          name: 'background-image'
        })
        
        canvas.add(img)
        canvas.sendToBack(img)
        canvas.renderAll()
      })
    } else {
      // Dibujar grid solo si no hay imagen de fondo
      if (showGrid) {
        drawGrid(canvas, plantilla.ancho_mm, plantilla.alto_mm, scale)
      }
    }

    // Cargar elementos existentes
    if (plantilla.elementos && plantilla.elementos.length > 0) {
      loadElements(canvas, plantilla.elementos, scale)
    }

    // Eventos
    canvas.on('selection:created', (e) => setSelectedObject(e.selected?.[0]))
    canvas.on('selection:updated', (e) => setSelectedObject(e.selected?.[0]))
    canvas.on('selection:cleared', () => setSelectedObject(null))
    canvas.on('object:modified', () => saveToHistory())

    // Guardar estado inicial
    saveToHistory()

    return () => {
      canvas.dispose()
      fabricRef.current = null
    }
  }, [plantilla, fabricReady])

  // Manejador de eventos de mouse para selección de celdas
  useEffect(() => {
    if (!fabricRef.current) return
    const canvas = fabricRef.current
    
    const onMouseDown = (e) => {
      if (gridMode !== 'select') return
      
      const pointer = canvas.getPointer(e.e)
      const scale = 3
      const cellSize = gridSize * scale
      
      const cellX = Math.floor(pointer.x / cellSize)
      const cellY = Math.floor(pointer.y / cellSize)
      
      setIsSelecting(true)
      setSelectionStart({ x: cellX, y: cellY })
      setSelectedCells([{ x: cellX, y: cellY }])
      drawCellSelectionRect([{ x: cellX, y: cellY }])
    }
    
    const onMouseMove = (e) => {
      if (!isSelecting || gridMode !== 'select' || !selectionStart) return
      
      const pointer = canvas.getPointer(e.e)
      const scale = 3
      const cellSize = gridSize * scale
      
      const cellX = Math.floor(pointer.x / cellSize)
      const cellY = Math.floor(pointer.y / cellSize)
      
      const minX = Math.min(selectionStart.x, cellX)
      const maxX = Math.max(selectionStart.x, cellX)
      const minY = Math.min(selectionStart.y, cellY)
      const maxY = Math.max(selectionStart.y, cellY)
      
      const cells = []
      for (let x = minX; x <= maxX; x++) {
        for (let y = minY; y <= maxY; y++) {
          cells.push({ x, y })
        }
      }
      
      setSelectedCells(cells)
      drawCellSelectionRect(cells)
    }
    
    const onMouseUp = () => {
      setIsSelecting(false)
    }
    
    canvas.on('mouse:down', onMouseDown)
    canvas.on('mouse:move', onMouseMove)
    canvas.on('mouse:up', onMouseUp)
    
    return () => {
      canvas.off('mouse:down', onMouseDown)
      canvas.off('mouse:move', onMouseMove)
      canvas.off('mouse:up', onMouseUp)
    }
  }, [gridMode, gridSize, isSelecting, selectionStart])

  // Función para dibujar el rectángulo de selección
  const drawCellSelectionRect = (cells) => {
    if (!fabricRef.current) return
    const fabric = window.fabric
    const canvas = fabricRef.current
    const scale = 3
    const cellSize = gridSize * scale
    
    const existing = canvas.getObjects().find(o => o.name === 'cell-selection')
    if (existing) canvas.remove(existing)
    
    if (cells.length === 0) return
    
    const minX = Math.min(...cells.map(c => c.x))
    const maxX = Math.max(...cells.map(c => c.x))
    const minY = Math.min(...cells.map(c => c.y))
    const maxY = Math.max(...cells.map(c => c.y))
    
    const selectionRect = new fabric.Rect({
      left: minX * cellSize,
      top: minY * cellSize,
      width: (maxX - minX + 1) * cellSize,
      height: (maxY - minY + 1) * cellSize,
      fill: 'rgba(59, 130, 246, 0.2)',
      stroke: '#3b82f6',
      strokeWidth: 2,
      selectable: false,
      evented: false,
      excludeFromExport: true,
      name: 'cell-selection'
    })
    
    canvas.add(selectionRect)
    canvas.renderAll()
  }

  // Redibujar cuadrícula cuando cambia el tamaño
  useEffect(() => {
    if (!fabricRef.current || !plantilla || plantilla.imagen_fondo) return
    redrawGrid()
  }, [gridSize, showGrid])

  // Actualizar visibilidad y selección de elementos según la capa activa
  useEffect(() => {
    if (!fabricRef.current) return
    const canvas = fabricRef.current
    
    canvas.getObjects().forEach(obj => {
      if (obj.name === 'grid' || obj.name === 'cell-selection' || obj.name === 'background-image') return
      
      const objLayer = obj.data?.layer || 'elementos'
      
      // Los elementos de la otra capa se ven con opacidad reducida y no son seleccionables
      if (objLayer !== activeLayer) {
        obj.set({
          opacity: 0.3,
          selectable: false,
          evented: false
        })
      } else {
        obj.set({
          opacity: 1,
          selectable: true,
          evented: true
        })
      }
    })
    
    // Deseleccionar si el elemento actual no pertenece a la capa activa
    const active = canvas.getActiveObject()
    if (active && active.data?.layer && active.data.layer !== activeLayer) {
      canvas.discardActiveObject()
    }
    
    canvas.renderAll()
  }, [activeLayer])

  const redrawGrid = () => {
    if (!fabricRef.current || !plantilla) return
    const canvas = fabricRef.current
    const scale = 3
    
    // Eliminar cuadrícula existente (NO los bordes creados)
    const objectsToRemove = canvas.getObjects().filter(obj => 
      obj.name === 'grid' || obj.name === 'cell-selection'
    )
    objectsToRemove.forEach(obj => canvas.remove(obj))
    
    // Dibujar nueva cuadrícula
    if (showGrid) {
      drawGrid(canvas, plantilla.ancho_mm, plantilla.alto_mm, scale)
    }
    
    canvas.renderAll()
  }

  const drawGrid = (canvas, widthMm, heightMm, scale) => {
    const fabric = window.fabric
    if (!fabric) return
    
    const cellSize = gridSize * scale
    const lines = []

    // Líneas verticales
    for (let x = cellSize; x < widthMm * scale; x += cellSize) {
      const isMajor = (x / scale) % 10 === 0
      lines.push(new fabric.Line([x, 0, x, heightMm * scale], {
        stroke: isMajor ? '#d1d5db' : '#e5e7eb',
        strokeWidth: isMajor ? 0.75 : 0.25,
        selectable: false,
        evented: false,
        excludeFromExport: true
      }))
    }

    // Líneas horizontales
    for (let y = cellSize; y < heightMm * scale; y += cellSize) {
      const isMajor = (y / scale) % 10 === 0
      lines.push(new fabric.Line([0, y, widthMm * scale, y], {
        stroke: isMajor ? '#d1d5db' : '#e5e7eb',
        strokeWidth: isMajor ? 0.75 : 0.25,
        selectable: false,
        evented: false,
        excludeFromExport: true
      }))
    }

    const grid = new fabric.Group(lines, {
      selectable: false,
      evented: false,
      excludeFromExport: true,
      name: 'grid'
    })

    canvas.add(grid)
    canvas.sendToBack(grid)
  }

  // Crear un rectángulo con borde basado en la selección de celdas
  const createBorderFromSelection = () => {
    if (selectedCells.length === 0) {
      toast.error('Selecciona celdas primero')
      return
    }
    
    const fabric = window.fabric
    const canvas = fabricRef.current
    const scale = 3
    const cellSize = gridSize * scale
    
    const minX = Math.min(...selectedCells.map(c => c.x))
    const maxX = Math.max(...selectedCells.map(c => c.x))
    const minY = Math.min(...selectedCells.map(c => c.y))
    const maxY = Math.max(...selectedCells.map(c => c.y))
    
    const rect = new fabric.Rect({
      left: minX * cellSize,
      top: minY * cellSize,
      width: (maxX - minX + 1) * cellSize,
      height: (maxY - minY + 1) * cellSize,
      fill: 'transparent',
      stroke: borderVisible ? borderColor : 'transparent',
      strokeWidth: borderVisible ? borderWidth * scale : 0,
      selectable: true,
      evented: true,
      data: { 
        tipo: 'rectangulo',
        layer: activeLayer,
        borderVisible: borderVisible,
        borderWidth: borderWidth,
        borderColor: borderColor
      }
    })
    
    canvas.add(rect)
    canvas.setActiveObject(rect)
    canvas.renderAll()
    
    clearCellSelection()
    setGridMode('normal')
    saveToHistory()
    toast.success('Rectángulo creado')
  }

  const clearCellSelection = () => {
    setSelectedCells([])
    setSelectionStart(null)
    if (fabricRef.current) {
      const existing = fabricRef.current.getObjects().find(o => o.name === 'cell-selection')
      if (existing) {
        fabricRef.current.remove(existing)
        fabricRef.current.renderAll()
      }
    }
  }

  // Actualizar borde del objeto seleccionado
  const updateSelectedBorder = (property, value) => {
    if (!selectedObject || !fabricRef.current) return
    
    const scale = 3
    
    switch(property) {
      case 'visible':
        setBorderVisible(value)
        selectedObject.set('stroke', value ? borderColor : 'transparent')
        selectedObject.set('strokeWidth', value ? borderWidth * scale : 0)
        break
      case 'width':
        setBorderWidth(value)
        if (borderVisible) {
          selectedObject.set('strokeWidth', value * scale)
        }
        break
      case 'color':
        setBorderColor(value)
        if (borderVisible) {
          selectedObject.set('stroke', value)
        }
        break
    }
    
    if (selectedObject.data) {
      selectedObject.data.borderVisible = borderVisible
      selectedObject.data.borderWidth = borderWidth
      selectedObject.data.borderColor = borderColor
    }
    
    fabricRef.current.renderAll()
  }

  const loadElements = (canvas, elementos, scale) => {
    const fabric = window.fabric
    if (!fabric) return
    
    elementos.forEach(elem => {
      let obj = null
      
      switch (elem.tipo) {
        case 'texto':
          obj = new fabric.IText(elem.contenido || elem.placeholder || 'Texto', {
            left: elem.x * scale,
            top: elem.y * scale,
            fontSize: (elem.fontSize || 12) * scale / 3,
            fontFamily: elem.fontFamily || 'Arial',
            fontWeight: elem.fontWeight || 'normal',
            fontStyle: elem.fontStyle || 'normal',
            fill: elem.color || '#000000',
            textAlign: elem.textAlign || 'left',
            data: { tipo: 'texto', variable: elem.variable, layer: elem.layer || (elem.variable ? 'variables' : 'elementos') }
          })
          break
          
        case 'imagen':
          // Crear placeholder para imagen
          obj = new fabric.Rect({
            left: elem.x * scale,
            top: elem.y * scale,
            width: (elem.width || 20) * scale,
            height: (elem.height || 20) * scale,
            fill: '#f3f4f6',
            stroke: '#d1d5db',
            strokeWidth: 1,
            data: { tipo: 'imagen', imagenId: elem.imagenId, layer: elem.layer || 'elementos' }
          })
          break
          
        case 'rectangulo':
          obj = new fabric.Rect({
            left: elem.x * scale,
            top: elem.y * scale,
            width: (elem.width || 20) * scale,
            height: (elem.height || 20) * scale,
            fill: elem.fill || 'transparent',
            stroke: elem.stroke || '#000000',
            strokeWidth: (elem.strokeWidth || 1) * scale,
            data: { tipo: 'rectangulo', layer: elem.layer || 'elementos' }
          })
          break
          
        case 'circulo':
          obj = new fabric.Circle({
            left: elem.x * scale,
            top: elem.y * scale,
            radius: (elem.radius || 10) * scale,
            fill: elem.fill || 'transparent',
            stroke: elem.stroke || '#000000',
            strokeWidth: (elem.strokeWidth || 1) * scale,
            data: { tipo: 'circulo', layer: elem.layer || 'elementos' }
          })
          break
          
        case 'linea':
          obj = new fabric.Line([
            elem.x1 * scale, elem.y1 * scale,
            elem.x2 * scale, elem.y2 * scale
          ], {
            stroke: elem.color || '#000000',
            strokeWidth: (elem.strokeWidth || 1) * scale,
            data: { tipo: 'linea', layer: elem.layer || 'elementos' }
          })
          break
      }
      
      if (obj) {
        canvas.add(obj)
      }
    })
    
    canvas.renderAll()
  }

  const saveToHistory = useCallback(() => {
    if (!fabricRef.current) return
    const json = fabricRef.current.toJSON(['data', 'name'])
    setHistory(prev => [...prev.slice(0, historyIndex + 1), json])
    setHistoryIndex(prev => prev + 1)
  }, [historyIndex])

  const undo = () => {
    if (historyIndex <= 0 || !fabricRef.current) return
    const newIndex = historyIndex - 1
    setHistoryIndex(newIndex)
    fabricRef.current.loadFromJSON(history[newIndex], () => {
      fabricRef.current.renderAll()
    })
  }

  // Herramientas de añadir elementos
  const addText = (variable = null) => {
    if (!fabricRef.current) return
    const fabric = window.fabric
    if (!fabric) return
    const scale = 3
    
    // Las variables siempre van a la capa 'variables', el texto normal va según la capa activa
    const layer = variable ? 'variables' : activeLayer
    
    const text = new fabric.IText(variable || 'Texto', {
      left: 50,
      top: 50,
      fontSize: 14,
      fontFamily: 'Arial',
      fill: '#000000',
      data: { tipo: 'texto', variable, layer }
    })
    
    fabricRef.current.add(text)
    fabricRef.current.setActiveObject(text)
    fabricRef.current.renderAll()
    saveToHistory()
  }

  const addRectangle = () => {
    if (!fabricRef.current) return
    const fabric = window.fabric
    if (!fabric) return
    
    const rect = new fabric.Rect({
      left: 50,
      top: 50,
      width: 60,
      height: 40,
      fill: 'transparent',
      stroke: '#000000',
      strokeWidth: 1,
      data: { tipo: 'rectangulo', layer: activeLayer }
    })
    
    fabricRef.current.add(rect)
    fabricRef.current.setActiveObject(rect)
    fabricRef.current.renderAll()
    saveToHistory()
  }

  const addCircle = () => {
    if (!fabricRef.current) return
    const fabric = window.fabric
    if (!fabric) return
    
    const circle = new fabric.Circle({
      left: 50,
      top: 50,
      radius: 25,
      fill: 'transparent',
      stroke: '#000000',
      strokeWidth: 1,
      data: { tipo: 'circulo', layer: activeLayer }
    })
    
    fabricRef.current.add(circle)
    fabricRef.current.setActiveObject(circle)
    fabricRef.current.renderAll()
    saveToHistory()
  }

  const addLine = () => {
    if (!fabricRef.current) return
    const fabric = window.fabric
    if (!fabric) return
    
    const line = new fabric.Line([50, 50, 150, 50], {
      stroke: '#000000',
      strokeWidth: 1,
      data: { tipo: 'linea', layer: activeLayer }
    })
    
    fabricRef.current.add(line)
    fabricRef.current.setActiveObject(line)
    fabricRef.current.renderAll()
    saveToHistory()
  }

  const addImage = (imagen) => {
    if (!fabricRef.current) return
    const fabric = window.fabric
    if (!fabric) return
    
    const imgSrc = getImageSrc(imagen)
    if (!imgSrc) {
      toast.error('No se puede cargar la imagen')
      return
    }
    
    fabric.Image.fromURL(imgSrc, (img) => {
      // Escalar imagen para que quepa
      const maxSize = 80
      const scale = Math.min(maxSize / img.width, maxSize / img.height, 1)
      
      img.set({
        left: 50,
        top: 50,
        scaleX: scale,
        scaleY: scale,
        data: { tipo: 'imagen', imagenId: imagen.id, layer: activeLayer }
      })
      
      fabricRef.current.add(img)
      fabricRef.current.setActiveObject(img)
      fabricRef.current.renderAll()
      saveToHistory()
    }, { crossOrigin: 'anonymous' })
    
    setShowImagesModal(false)
  }

  const deleteSelected = () => {
    if (!fabricRef.current) return
    const active = fabricRef.current.getActiveObjects()
    if (active.length === 0) return
    
    active.forEach(obj => {
      if (obj.name !== 'grid') {
        fabricRef.current.remove(obj)
      }
    })
    fabricRef.current.discardActiveObject()
    fabricRef.current.renderAll()
    saveToHistory()
  }

  const duplicateSelected = () => {
    if (!fabricRef.current || !selectedObject) return
    
    selectedObject.clone((cloned) => {
      cloned.set({
        left: cloned.left + 20,
        top: cloned.top + 20
      })
      fabricRef.current.add(cloned)
      fabricRef.current.setActiveObject(cloned)
      fabricRef.current.renderAll()
      saveToHistory()
    }, ['data'])
  }

  // Zoom
  const handleZoom = (delta) => {
    if (!fabricRef.current) return
    let newZoom = zoom + delta
    newZoom = Math.max(0.5, Math.min(3, newZoom))
    setZoom(newZoom)
    fabricRef.current.setZoom(newZoom)
    fabricRef.current.renderAll()
  }

  // Guardar plantilla
  const handleSave = async () => {
    if (!fabricRef.current || !plantilla) return
    
    try {
      const scale = 3
      const objects = fabricRef.current.getObjects().filter(obj => 
        obj.name !== 'grid' && obj.name !== 'cell-selection'
      )
      
      const elementos = objects.map(obj => {
        const data = obj.data || {}
        const base = {
          tipo: data.tipo,
          x: obj.left / scale,
          y: obj.top / scale,
          layer: data.layer || 'elementos'
        }
        
        switch (data.tipo) {
          case 'texto':
            return {
              ...base,
              contenido: obj.text,
              fontSize: obj.fontSize * 3 / scale,
              fontFamily: obj.fontFamily,
              fontWeight: obj.fontWeight,
              fontStyle: obj.fontStyle,
              color: obj.fill,
              textAlign: obj.textAlign,
              variable: data.variable,
              layer: data.layer || (data.variable ? 'variables' : 'elementos')
            }
          case 'imagen':
            return {
              ...base,
              width: (obj.width * obj.scaleX) / scale,
              height: (obj.height * obj.scaleY) / scale,
              imagenId: data.imagenId
            }
          case 'rectangulo':
          case 'grid-border':
            return {
              ...base,
              tipo: 'rectangulo',
              width: (obj.width * (obj.scaleX || 1)) / scale,
              height: (obj.height * (obj.scaleY || 1)) / scale,
              fill: obj.fill || 'transparent',
              stroke: obj.stroke || 'transparent',
              strokeWidth: (obj.strokeWidth || 0) / scale
            }
          case 'circulo':
            return {
              ...base,
              radius: obj.radius / scale,
              fill: obj.fill,
              stroke: obj.stroke,
              strokeWidth: (obj.strokeWidth || 0) / scale
            }
          case 'linea':
            return {
              tipo: 'linea',
              x1: obj.x1 / scale,
              y1: obj.y1 / scale,
              x2: obj.x2 / scale,
              y2: obj.y2 / scale,
              color: obj.stroke,
              strokeWidth: (obj.strokeWidth || 0) / scale,
              layer: data.layer || 'elementos'
            }
          default:
            return base
        }
      })
      
      await updatePlantilla(plantilla.id, { ...plantilla, elementos })
      toast.success('Plantilla guardada')
    } catch (error) {
      toast.error('Error al guardar')
      console.error(error)
    }
  }

  // Exportar como imagen
  const exportAsImage = () => {
    if (!fabricRef.current) return
    
    // Ocultar grid temporalmente
    const gridObj = fabricRef.current.getObjects().find(o => o.name === 'grid')
    if (gridObj) gridObj.visible = false
    fabricRef.current.renderAll()
    
    const dataURL = fabricRef.current.toDataURL({
      format: 'png',
      quality: 1,
      multiplier: 2
    })
    
    // Restaurar grid
    if (gridObj) gridObj.visible = showGrid
    fabricRef.current.renderAll()
    
    // Descargar
    const link = document.createElement('a')
    link.download = `${plantilla?.nombre || 'etiqueta'}.png`
    link.href = dataURL
    link.click()
  }

  // Propiedades del objeto seleccionado
  const updateSelectedProperty = (prop, value) => {
    if (!selectedObject || !fabricRef.current) return
    selectedObject.set(prop, value)
    fabricRef.current.renderAll()
    setSelectedObject({ ...selectedObject })
  }

  if (notFound) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <div className="text-secondary-400">
          <ImageIcon className="w-16 h-16" />
        </div>
        <h2 className="text-xl font-semibold text-secondary-700">
          {!id ? 'Selecciona una plantilla primero' : 'Plantilla no encontrada'}
        </h2>
        <p className="text-secondary-500 text-center max-w-md">
          {!id 
            ? 'Para usar el Editor, primero ve a Plantillas y haz clic en "Editar" en la plantilla que deseas modificar.' 
            : 'La plantilla solicitada no existe o fue eliminada.'}
        </p>
        <button onClick={() => navigate('/plantillas')} className="btn btn-primary">
          <ArrowLeft className="w-4 h-4" />
          Ir a Plantillas
        </button>
      </div>
    )
  }

  if (!plantilla || loadingPlantillas) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="spinner text-primary-500"></div>
      </div>
    )
  }

  return (
    <div className="h-[calc(100vh-120px)] flex flex-col animate-fade-in">
      {/* Toolbar superior */}
      <div className="bg-white border-b border-secondary-200 p-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/plantillas')} className="btn btn-secondary btn-sm">
            <ArrowLeft className="w-4 h-4" />
            Volver
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-secondary-900">{plantilla.nombre}</h1>
              {plantilla.imagen_fondo && (
                <span className="px-2 py-0.5 text-xs bg-primary-100 text-primary-700 rounded-full">
                  Con imagen
                </span>
              )}
            </div>
            <p className="text-xs text-secondary-500">{plantilla.ancho_mm} × {plantilla.alto_mm} mm</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button onClick={undo} className="btn btn-secondary btn-sm" title="Deshacer">
            <RotateCcw className="w-4 h-4" />
          </button>
          <div className="h-6 w-px bg-secondary-200" />
          
          {/* Selector de capas */}
          <div className="flex items-center gap-1 bg-secondary-100 rounded-lg p-1">
            <button
              onClick={() => setActiveLayer('elementos')}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                activeLayer === 'elementos' 
                  ? 'bg-white text-primary-700 shadow-sm' 
                  : 'text-secondary-600 hover:text-secondary-800'
              }`}
              title="Capa de elementos (formas, rectángulos, imágenes)"
            >
              <Layers className="w-3 h-3 inline mr-1" />
              Elementos
            </button>
            <button
              onClick={() => setActiveLayer('variables')}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                activeLayer === 'variables' 
                  ? 'bg-white text-primary-700 shadow-sm' 
                  : 'text-secondary-600 hover:text-secondary-800'
              }`}
              title="Capa de variables dinámicas"
            >
              <Type className="w-3 h-3 inline mr-1" />
              Variables
            </button>
          </div>
          
          <div className="h-6 w-px bg-secondary-200" />
          <button onClick={() => handleZoom(-0.25)} className="btn btn-secondary btn-sm">
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-sm text-secondary-600 w-16 text-center">{Math.round(zoom * 100)}%</span>
          <button onClick={() => handleZoom(0.25)} className="btn btn-secondary btn-sm">
            <ZoomIn className="w-4 h-4" />
          </button>
          <div className="h-6 w-px bg-secondary-200" />
          <button 
            onClick={() => setShowGrid(!showGrid)} 
            className={`btn btn-sm ${showGrid ? 'btn-primary' : 'btn-secondary'}`}
            title="Mostrar cuadrícula"
          >
            <Grid className="w-4 h-4" />
          </button>
          <button onClick={exportAsImage} className="btn btn-secondary btn-sm" title="Exportar PNG">
            <Download className="w-4 h-4" />
          </button>
          <button onClick={handleSave} className="btn btn-primary btn-sm">
            <Save className="w-4 h-4" />
            Guardar
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Panel izquierdo - Herramientas */}
        <div className="w-64 bg-white border-r border-secondary-200 p-4 space-y-6 overflow-y-auto">
          {/* Indicador de plantilla con imagen */}
          {plantilla.imagen_fondo && (
            <div className="bg-primary-50 border border-primary-200 rounded-lg p-3">
              <p className="text-xs font-medium text-primary-700 flex items-center gap-2">
                <ImageIcon className="w-4 h-4" />
                Plantilla con imagen de fondo
              </p>
              <p className="text-xs text-primary-600 mt-1">
                Solo puedes agregar variables de texto sobre la imagen.
              </p>
            </div>
          )}

          {/* Elementos - Solo texto si hay imagen de fondo */}
          <div>
            <h3 className="text-sm font-semibold text-secondary-700 mb-3">
              {plantilla.imagen_fondo ? 'Agregar Texto' : 'Elementos'}
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => addText()} className="btn btn-secondary btn-sm flex-col py-3">
                <Type className="w-5 h-5 mb-1" />
                <span className="text-xs">Texto</span>
              </button>
              
              {/* Mostrar más opciones solo si NO hay imagen de fondo */}
              {!plantilla.imagen_fondo && (
                <>
                  <button onClick={() => setShowImagesModal(true)} className="btn btn-secondary btn-sm flex-col py-3">
                    <ImageIcon className="w-5 h-5 mb-1" />
                    <span className="text-xs">Imagen</span>
                  </button>
                  <button onClick={addRectangle} className="btn btn-secondary btn-sm flex-col py-3">
                    <Square className="w-5 h-5 mb-1" />
                    <span className="text-xs">Rectángulo</span>
                  </button>
                  <button onClick={addCircle} className="btn btn-secondary btn-sm flex-col py-3">
                    <Circle className="w-5 h-5 mb-1" />
                    <span className="text-xs">Círculo</span>
                  </button>
                  <button onClick={addLine} className="btn btn-secondary btn-sm flex-col py-3 col-span-2">
                    <Minus className="w-5 h-5 mb-1" />
                    <span className="text-xs">Línea</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-secondary-700 mb-3">Variables Dinámicas</h3>
            <p className="text-xs text-secondary-500 mb-2">
              Haz clic para agregar al diseño
            </p>
            <div className="space-y-1">
              {variables.map(v => (
                <button 
                  key={v.key}
                  onClick={() => addText(v.key)}
                  className="w-full text-left px-3 py-2 text-sm bg-secondary-50 hover:bg-secondary-100 rounded-lg transition-colors"
                >
                  <span className="font-mono text-xs text-primary-600">{v.key}</span>
                  <span className="text-secondary-500 ml-2">{v.label}</span>
                </button>
              ))}
            </div>
          </div>

          {selectedObject && (
            <div>
              <h3 className="text-sm font-semibold text-secondary-700 mb-3">Acciones</h3>
              <div className="flex gap-2">
                <button onClick={duplicateSelected} className="btn btn-secondary btn-sm flex-1">
                  <Copy className="w-4 h-4" />
                </button>
                <button onClick={deleteSelected} className="btn btn-secondary btn-sm flex-1 text-danger-500">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Control de Cuadrícula y Bordes - Solo si NO hay imagen de fondo */}
          {!plantilla.imagen_fondo && (
            <div className="border-t border-secondary-200 pt-4">
              <h3 className="text-sm font-semibold text-secondary-700 mb-3">Cuadrícula</h3>
              
              {/* Toggle de visibilidad */}
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-secondary-600">Mostrar cuadrícula</span>
                <button
                  onClick={() => setShowGrid(!showGrid)}
                  className={`px-2 py-1 text-xs rounded ${showGrid ? 'bg-primary-100 text-primary-700' : 'bg-secondary-100 text-secondary-500'}`}
                >
                  {showGrid ? 'Sí' : 'No'}
                </button>
              </div>

              {/* Tamaño de celda */}
              <div className="mb-3">
                <label className="text-xs text-secondary-500 block mb-1">
                  Tamaño de celda: {gridSize}mm
                </label>
                <input
                  type="range"
                  min="1"
                  max="20"
                  value={gridSize}
                  onChange={(e) => setGridSize(parseInt(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-secondary-400">
                  <span>1mm</span>
                  <span>10mm</span>
                  <span>20mm</span>
                </div>
              </div>

              {/* Modo de selección */}
              <div className="mb-3">
                <label className="text-xs text-secondary-500 block mb-1">Modo</label>
                <div className="flex gap-1">
                  <button
                    onClick={() => { setGridMode('normal'); clearCellSelection(); }}
                    className={`flex-1 px-2 py-1 text-xs rounded ${gridMode === 'normal' ? 'bg-primary-500 text-white' : 'bg-secondary-100 text-secondary-600'}`}
                  >
                    Normal
                  </button>
                  <button
                    onClick={() => setGridMode('select')}
                    className={`flex-1 px-2 py-1 text-xs rounded ${gridMode === 'select' ? 'bg-primary-500 text-white' : 'bg-secondary-100 text-secondary-600'}`}
                  >
                    Seleccionar
                  </button>
                </div>
                {gridMode === 'select' && (
                  <p className="text-xs text-secondary-400 mt-1">
                    Arrastra para seleccionar celdas
                  </p>
                )}
              </div>

              {/* Acciones de selección - Crear borde */}
              {selectedCells.length > 0 && (
                <div className="mb-3 p-2 bg-primary-50 rounded">
                  <p className="text-xs text-primary-700 mb-2">
                    {selectedCells.length} celdas seleccionadas
                  </p>
                  
                  {/* Configuración del borde */}
                  <div className="space-y-2 mb-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-secondary-600">Borde visible</span>
                      <button
                        onClick={() => setBorderVisible(!borderVisible)}
                        className={`px-2 py-0.5 text-xs rounded ${borderVisible ? 'bg-primary-500 text-white' : 'bg-secondary-200 text-secondary-600'}`}
                      >
                        {borderVisible ? 'Sí' : 'No'}
                      </button>
                    </div>
                    
                    {borderVisible && (
                      <>
                        <div>
                          <label className="text-xs text-secondary-500 block mb-1">
                            Grosor: {borderWidth}px
                          </label>
                          <input
                            type="range"
                            min="0.5"
                            max="5"
                            step="0.5"
                            value={borderWidth}
                            onChange={(e) => setBorderWidth(parseFloat(e.target.value))}
                            className="w-full"
                          />
                        </div>
                        
                        <div>
                          <label className="text-xs text-secondary-500 block mb-1">Color del borde</label>
                          <input
                            type="color"
                            value={borderColor}
                            onChange={(e) => setBorderColor(e.target.value)}
                            className="w-full h-8 rounded cursor-pointer"
                          />
                        </div>
                      </>
                    )}
                  </div>

                  <button
                    onClick={createBorderFromSelection}
                    className="w-full px-2 py-1.5 text-xs bg-primary-500 text-white rounded hover:bg-primary-600 font-medium"
                  >
                    Crear Rectángulo
                  </button>
                  <button
                    onClick={clearCellSelection}
                    className="w-full px-2 py-1 text-xs text-secondary-500 mt-1 hover:text-secondary-700"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Canvas central */}
        <div className="flex-1 bg-secondary-100 overflow-auto p-8 flex items-center justify-center">
          <div className="shadow-xl">
            <canvas ref={canvasRef} />
          </div>
        </div>

        {/* Panel derecho - Propiedades */}
        <div className="w-64 bg-white border-l border-secondary-200 p-4 overflow-y-auto">
          {selectedObject ? (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-secondary-700">Propiedades</h3>
              
              {/* Posición */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-secondary-500">X</label>
                  <input
                    type="number"
                    value={Math.round(selectedObject.left || 0)}
                    onChange={(e) => updateSelectedProperty('left', parseInt(e.target.value))}
                    className="input input-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-secondary-500">Y</label>
                  <input
                    type="number"
                    value={Math.round(selectedObject.top || 0)}
                    onChange={(e) => updateSelectedProperty('top', parseInt(e.target.value))}
                    className="input input-sm"
                  />
                </div>
              </div>

              {/* Tamaño para rectángulos/imágenes */}
              {(selectedObject.type === 'rect' || selectedObject.type === 'image') && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-secondary-500">Ancho</label>
                    <input
                      type="number"
                      value={Math.round((selectedObject.width || 0) * (selectedObject.scaleX || 1))}
                      onChange={(e) => {
                        const newWidth = parseInt(e.target.value)
                        updateSelectedProperty('width', newWidth)
                        updateSelectedProperty('scaleX', 1)
                      }}
                      className="input input-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-secondary-500">Alto</label>
                    <input
                      type="number"
                      value={Math.round((selectedObject.height || 0) * (selectedObject.scaleY || 1))}
                      onChange={(e) => {
                        const newHeight = parseInt(e.target.value)
                        updateSelectedProperty('height', newHeight)
                        updateSelectedProperty('scaleY', 1)
                      }}
                      className="input input-sm"
                    />
                  </div>
                </div>
              )}

              {/* Propiedades de texto */}
              {selectedObject.type === 'i-text' && (
                <>
                  <div>
                    <label className="text-xs text-secondary-500">Tamaño</label>
                    <input
                      type="number"
                      value={selectedObject.fontSize || 14}
                      onChange={(e) => updateSelectedProperty('fontSize', parseInt(e.target.value))}
                      className="input input-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-secondary-500">Fuente</label>
                    <select
                      value={selectedObject.fontFamily || 'Arial'}
                      onChange={(e) => updateSelectedProperty('fontFamily', e.target.value)}
                      className="input input-sm"
                    >
                      <option value="Arial">Arial</option>
                      <option value="Helvetica">Helvetica</option>
                      <option value="Times New Roman">Times New Roman</option>
                      <option value="Courier New">Courier New</option>
                      <option value="Georgia">Georgia</option>
                    </select>
                  </div>
                  <div className="flex gap-1">
                    <button 
                      onClick={() => updateSelectedProperty('fontWeight', selectedObject.fontWeight === 'bold' ? 'normal' : 'bold')}
                      className={`btn btn-sm ${selectedObject.fontWeight === 'bold' ? 'btn-primary' : 'btn-secondary'}`}
                    >
                      <Bold className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => updateSelectedProperty('fontStyle', selectedObject.fontStyle === 'italic' ? 'normal' : 'italic')}
                      className={`btn btn-sm ${selectedObject.fontStyle === 'italic' ? 'btn-primary' : 'btn-secondary'}`}
                    >
                      <Italic className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => updateSelectedProperty('textAlign', 'left')}
                      className={`btn btn-sm ${selectedObject.textAlign === 'left' ? 'btn-primary' : 'btn-secondary'}`}
                    >
                      <AlignLeft className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => updateSelectedProperty('textAlign', 'center')}
                      className={`btn btn-sm ${selectedObject.textAlign === 'center' ? 'btn-primary' : 'btn-secondary'}`}
                    >
                      <AlignCenter className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => updateSelectedProperty('textAlign', 'right')}
                      className={`btn btn-sm ${selectedObject.textAlign === 'right' ? 'btn-primary' : 'btn-secondary'}`}
                    >
                      <AlignRight className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}

              {/* Color */}
              <div>
                <label className="text-xs text-secondary-500">Color</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={selectedObject.fill || selectedObject.stroke || '#000000'}
                    onChange={(e) => {
                      if (selectedObject.type === 'i-text') {
                        updateSelectedProperty('fill', e.target.value)
                      } else if (selectedObject.type === 'line') {
                        updateSelectedProperty('stroke', e.target.value)
                      } else {
                        updateSelectedProperty('stroke', e.target.value)
                      }
                    }}
                    className="w-10 h-10 rounded cursor-pointer"
                  />
                  <input
                    type="text"
                    value={selectedObject.fill || selectedObject.stroke || '#000000'}
                    onChange={(e) => {
                      if (selectedObject.type === 'i-text') {
                        updateSelectedProperty('fill', e.target.value)
                      } else {
                        updateSelectedProperty('stroke', e.target.value)
                      }
                    }}
                    className="input input-sm flex-1 font-mono"
                  />
                </div>
              </div>

              {/* Grosor de línea y color de borde */}
              {(selectedObject.type === 'rect' || selectedObject.type === 'circle' || selectedObject.type === 'line') && (
                <div className="space-y-2 border-t border-secondary-100 pt-3">
                  <h4 className="text-xs font-semibold text-secondary-600">Borde</h4>
                  
                  {/* Toggle borde visible */}
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-secondary-500">Visible</span>
                    <button
                      onClick={() => {
                        const isVisible = selectedObject.stroke !== 'transparent' && selectedObject.strokeWidth > 0
                        if (isVisible) {
                          updateSelectedProperty('stroke', 'transparent')
                          updateSelectedProperty('strokeWidth', 0)
                        } else {
                          updateSelectedProperty('stroke', '#000000')
                          updateSelectedProperty('strokeWidth', 3) // scale = 3, so 1px
                        }
                      }}
                      className={`px-2 py-0.5 text-xs rounded ${selectedObject.stroke !== 'transparent' && selectedObject.strokeWidth > 0 ? 'bg-primary-500 text-white' : 'bg-secondary-200 text-secondary-600'}`}
                    >
                      {selectedObject.stroke !== 'transparent' && selectedObject.strokeWidth > 0 ? 'Sí' : 'No'}
                    </button>
                  </div>
                  
                  {selectedObject.stroke !== 'transparent' && selectedObject.strokeWidth > 0 && (
                    <>
                      <div>
                        <label className="text-xs text-secondary-500">Grosor (mm)</label>
                        <input
                          type="number"
                          value={Math.round((selectedObject.strokeWidth || 3) / 3 * 10) / 10}
                          onChange={(e) => updateSelectedProperty('strokeWidth', parseFloat(e.target.value) * 3)}
                          className="input input-sm"
                          min="0.5"
                          max="10"
                          step="0.5"
                        />
                      </div>
                      
                      <div>
                        <label className="text-xs text-secondary-500">Color del borde</label>
                        <div className="flex gap-2">
                          <input
                            type="color"
                            value={selectedObject.stroke || '#000000'}
                            onChange={(e) => updateSelectedProperty('stroke', e.target.value)}
                            className="w-10 h-10 rounded cursor-pointer"
                          />
                          <input
                            type="text"
                            value={selectedObject.stroke || '#000000'}
                            onChange={(e) => updateSelectedProperty('stroke', e.target.value)}
                            className="input input-sm flex-1 font-mono"
                          />
                        </div>
                      </div>
                    </>
                  )}
                  
                  {/* Color de relleno para rect/circle */}
                  {(selectedObject.type === 'rect' || selectedObject.type === 'circle') && (
                    <div>
                      <label className="text-xs text-secondary-500">Color de relleno</label>
                      <div className="flex gap-2 items-center">
                        <input
                          type="color"
                          value={selectedObject.fill === 'transparent' ? '#ffffff' : (selectedObject.fill || '#ffffff')}
                          onChange={(e) => updateSelectedProperty('fill', e.target.value)}
                          className="w-10 h-10 rounded cursor-pointer"
                        />
                        <button
                          onClick={() => updateSelectedProperty('fill', 'transparent')}
                          className={`px-2 py-1 text-xs rounded ${selectedObject.fill === 'transparent' ? 'bg-primary-500 text-white' : 'bg-secondary-100 text-secondary-600'}`}
                        >
                          Sin relleno
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Rotación */}
              <div>
                <label className="text-xs text-secondary-500">Rotación</label>
                <input
                  type="number"
                  value={Math.round(selectedObject.angle || 0)}
                  onChange={(e) => updateSelectedProperty('angle', parseInt(e.target.value))}
                  className="input input-sm"
                />
              </div>
            </div>
          ) : (
            <div className="text-center text-secondary-400 py-8">
              <Layers className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="text-sm">Selecciona un elemento para ver sus propiedades</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal de selección de imágenes */}
      <Modal
        isOpen={showImagesModal}
        onClose={() => setShowImagesModal(false)}
        title="Seleccionar Imagen"
        size="lg"
      >
        <div className="grid grid-cols-4 gap-3 max-h-96 overflow-y-auto">
          {imagenes.map(img => (
            <div 
              key={img.id}
              onClick={() => addImage(img)}
              className="cursor-pointer rounded-lg overflow-hidden border-2 border-transparent hover:border-primary-500 transition-colors"
            >
              <div className="aspect-square bg-secondary-100">
                <img
                  src={getImageSrc(img)}
                  alt={img.nombre}
                  className="w-full h-full object-contain"
                />
              </div>
              <p className="text-xs text-center p-1 truncate">{img.nombre}</p>
            </div>
          ))}
          {imagenes.length === 0 && (
            <div className="col-span-4 text-center py-8 text-secondary-400">
              No hay imágenes disponibles
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}

export default EditorEtiquetas
