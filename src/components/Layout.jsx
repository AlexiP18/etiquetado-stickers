import React, { useState, useEffect, useCallback } from 'react'
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  ClipboardList,
  Package,
  Users,
  Palette,
  Image,
  FileText,
  Settings,
  Menu,
  X,
  Tag,
  Building2,
  ChevronRight,
  Search,
  Bell,
  BarChart3
} from 'lucide-react'
import GlobalSearch from './GlobalSearch'
import { ConnectionStatusBadge } from './ConnectionStatus'

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Órdenes', href: '/ordenes', icon: ClipboardList },
  { name: 'Productos', href: '/productos', icon: Package },
  { name: 'Clientes', href: '/clientes', icon: Users },
  { 
    name: 'Catálogos', 
    icon: Tag,
    children: [
      { name: 'Marcas', href: '/marcas', icon: Building2 },
      { name: 'Colores', href: '/colores', icon: Palette },
      { name: 'Imágenes', href: '/imagenes', icon: Image },
    ]
  },
  { name: 'Plantillas', href: '/plantillas', icon: FileText },
  { name: 'Reportes', href: '/reportes', icon: BarChart3 },
  { name: 'Configuración', href: '/configuracion', icon: Settings },
]

function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [expandedMenus, setExpandedMenus] = useState(['Catálogos'])
  const [showSearch, setShowSearch] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  // Atajos de teclado globales
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl+K o Cmd+K para búsqueda
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setShowSearch(true)
      }
      // Ctrl+N para nueva orden
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault()
        navigate('/ordenes')
      }
      // Ctrl+, para configuración
      if ((e.ctrlKey || e.metaKey) && e.key === ',') {
        e.preventDefault()
        navigate('/configuracion')
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [navigate])

  const handleSearchAction = (action) => {
    switch (action) {
      case 'create-orden':
        navigate('/ordenes')
        break
      case 'import-excel':
        navigate('/ordenes')
        break
      default:
        break
    }
  }

  const toggleMenu = (name) => {
    setExpandedMenus(prev => 
      prev.includes(name) 
        ? prev.filter(n => n !== name)
        : [...prev, name]
    )
  }

  const NavItem = ({ item }) => {
    const isActive = location.pathname === item.href
    const hasChildren = item.children && item.children.length > 0
    const isExpanded = expandedMenus.includes(item.name)

    if (hasChildren) {
      return (
        <div>
          <button
            onClick={() => toggleMenu(item.name)}
            className={`w-full sidebar-item ${isExpanded ? 'bg-secondary-50 dark:bg-slate-700' : ''}`}
          >
            <item.icon className="w-5 h-5" />
            {sidebarOpen && (
              <>
                <span className="flex-1 text-left">{item.name}</span>
                <ChevronRight 
                  className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`} 
                />
              </>
            )}
          </button>
          {sidebarOpen && isExpanded && (
            <div className="ml-4 mt-1 space-y-1">
              {item.children.map(child => (
                <NavLink
                  key={child.href}
                  to={child.href}
                  className={({ isActive }) => 
                    `sidebar-item text-sm ${isActive ? 'active' : ''}`
                  }
                >
                  <child.icon className="w-4 h-4" />
                  <span>{child.name}</span>
                </NavLink>
              ))}
            </div>
          )}
        </div>
      )
    }

    return (
      <NavLink
        to={item.href}
        className={({ isActive }) => 
          `sidebar-item ${isActive ? 'active' : ''}`
        }
      >
        <item.icon className="w-5 h-5" />
        {sidebarOpen && <span>{item.name}</span>}
      </NavLink>
    )
  }

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-slate-900">
      {/* Sidebar */}
      <aside 
        className={`sidebar transition-all duration-300 ${
          sidebarOpen ? 'w-64' : 'w-20'
        }`}
      >
        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-secondary-200 dark:border-slate-700">
          {sidebarOpen && (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center">
                <Tag className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-secondary-900 dark:text-white">StickerApp</h1>
                <span className="text-xs text-secondary-500 dark:text-slate-400">Pro v2.0</span>
              </div>
            </div>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-secondary-100 dark:hover:bg-slate-700 rounded-lg transition-colors text-secondary-700 dark:text-slate-300"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 space-y-1 overflow-y-auto">
          {navigation.map(item => (
            <NavItem key={item.name} item={item} />
          ))}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-secondary-200 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <div className="status-dot online"></div>
            {sidebarOpen && (
              <span className="text-xs text-secondary-500 dark:text-slate-400">Sistema Local Activo</span>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="h-16 bg-white dark:bg-slate-800 border-b border-secondary-200 dark:border-slate-700 flex items-center justify-between px-6">
          <div>
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">
              {navigation.find(n => n.href === location.pathname)?.name || 
               navigation.flatMap(n => n.children || []).find(c => c.href === location.pathname)?.name ||
               'StickerApp Pro'}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            {/* Search Button */}
            <button
              onClick={() => setShowSearch(true)}
              className="flex items-center gap-2 px-3 py-2 bg-secondary-100 dark:bg-slate-700 hover:bg-secondary-200 dark:hover:bg-slate-600 rounded-xl text-secondary-500 dark:text-slate-300 transition-colors"
            >
              <Search className="w-4 h-4" />
              <span className="text-sm hidden sm:inline">Buscar...</span>
              <kbd className="hidden sm:inline-flex px-1.5 py-0.5 text-xs bg-white dark:bg-slate-600 rounded border border-secondary-200 dark:border-slate-600">
                ⌘K
              </kbd>
            </button>
            
            {/* Notifications placeholder */}
            <button className="p-2 hover:bg-secondary-100 dark:hover:bg-slate-700 rounded-xl text-secondary-500 dark:text-slate-400 transition-colors relative">
              <Bell className="w-5 h-5" />
            </button>
            
            {/* Connection Status */}
            <ConnectionStatusBadge />
            
            {/* Date */}
            <div className="text-sm text-secondary-500 dark:text-slate-400 hidden md:block">
              {new Date().toLocaleDateString('es-EC', { 
                weekday: 'short', 
                month: 'short', 
                day: 'numeric' 
              })}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto p-6 dark:bg-slate-900">
          <Outlet />
        </div>
      </main>

      {/* Global Search Modal */}
      <GlobalSearch 
        isOpen={showSearch} 
        onClose={() => setShowSearch(false)}
        onAction={handleSearchAction}
      />
    </div>
  )
}

export default Layout
