import React, { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Ordenes from './pages/Ordenes'
import OrdenDetalle from './pages/OrdenDetalle'
import Productos from './pages/Productos'
import Clientes from './pages/Clientes'
import Marcas from './pages/Marcas'
import Colores from './pages/Colores'
import Imagenes from './pages/Imagenes'
import Plantillas from './pages/Plantillas'
import EditorEtiquetas from './pages/EditorEtiquetas'
import Configuracion from './pages/Configuracion'
import Reportes from './pages/Reportes'
import { ToastProvider } from './components/Toast'
import { KeyboardShortcutsProvider } from './components/KeyboardShortcuts'

// Contexto para el tema
export const ThemeContext = React.createContext({
  theme: 'light',
  setTheme: () => {}
})

export const useTheme = () => React.useContext(ThemeContext)

function App() {
  const [theme, setTheme] = useState('light')

  // Cargar tema guardado al iniciar
  useEffect(() => {
    const loadTheme = async () => {
      try {
        const config = await window.electronAPI?.getConfiguracion?.()
        if (config?.tema) {
          applyTheme(config.tema)
        }
      } catch (e) {
        // Intentar desde localStorage como fallback
        const savedTheme = localStorage.getItem('theme') || 'light'
        applyTheme(savedTheme)
      }
    }
    loadTheme()
  }, [])

  const applyTheme = (newTheme) => {
    let effectiveTheme = newTheme
    
    // Si es 'system', detectar preferencia del sistema
    if (newTheme === 'system') {
      effectiveTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    }
    
    // Aplicar clase al documento
    if (effectiveTheme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    
    setTheme(newTheme)
    localStorage.setItem('theme', newTheme)
  }

  // Escuchar cambios en preferencia del sistema
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = () => {
      if (theme === 'system') {
        applyTheme('system')
      }
    }
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [theme])

  return (
    <ThemeContext.Provider value={{ theme, setTheme: applyTheme }}>
      <ToastProvider position="top-right">
        <KeyboardShortcutsProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<Dashboard />} />
                <Route path="ordenes" element={<Ordenes />} />
                <Route path="ordenes/:id" element={<OrdenDetalle />} />
                <Route path="productos" element={<Productos />} />
                <Route path="clientes" element={<Clientes />} />
                <Route path="marcas" element={<Marcas />} />
                <Route path="colores" element={<Colores />} />
                <Route path="imagenes" element={<Imagenes />} />
                <Route path="plantillas" element={<Plantillas />} />
                <Route path="editor-etiquetas/:id?" element={<EditorEtiquetas />} />
                <Route path="reportes" element={<Reportes />} />
                <Route path="configuracion" element={<Configuracion />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </KeyboardShortcutsProvider>
      </ToastProvider>
    </ThemeContext.Provider>
  )
}

export default App
