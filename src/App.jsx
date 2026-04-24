import { useState, useEffect } from 'react'
import Auth from './components/Auth'
import TodoList from './components/TodoList'
import CalendarView from './components/CalendarView'
import ThemeStore from './components/ThemeStore'
import MfaSetup from './components/MfaSetup'
import './App.css'

function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user')
    return saved ? JSON.parse(saved) : null
  })

  const [activeView, setActiveView] = useState('tasks') // 'tasks', 'calendar', 'settings'

  const handleLogin = (userInfo) => {
    setUser(userInfo)
    localStorage.setItem('user', JSON.stringify(userInfo))
  }

  const handleLogout = () => {
    setUser(null)
    localStorage.removeItem('user')
  }

  if (!user) {
    return (
      <div className="app-wrapper login-mode" style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh',
        background: 'radial-gradient(circle at top right, #1e1b4b, #0f172a)'
      }}>
        <div style={{ position: 'absolute', top: '40px', textAlign: 'center', width: '100%' }}>
          <h1 style={{ fontSize: '2.5rem', fontWeight: '800', color: 'white', letterSpacing: '-0.05em' }}>
            Aura<span style={{ color: 'var(--primary)' }}>Task</span>
          </h1>
        </div>
        <Auth onLogin={handleLogin} />
      </div>
    )
  }

  return (
    <div className="dashboard-layout" style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: 'var(--bg-primary)' }}>
      {/* Sidebar */}
      <aside className="sidebar glass" style={{ 
        width: 'var(--sidebar-width)', 
        padding: '2rem 1.5rem', 
        display: 'flex', 
        flexDirection: 'column',
        zIndex: 10
      }}>
        <div style={{ marginBottom: '3rem' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: '800', color: 'white' }}>
            Aura<span style={{ color: 'var(--primary)' }}>Task</span>
          </h2>
        </div>

        <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <SidebarLink 
            active={activeView === 'tasks'} 
            onClick={() => setActiveView('tasks')}
            icon="📋"
            label="Tasks"
          />
          <SidebarLink 
            active={activeView === 'calendar'} 
            onClick={() => setActiveView('calendar')}
            icon="📅"
            label="Calendar"
          />
          <SidebarLink 
            active={activeView === 'settings'} 
            onClick={() => setActiveView('settings')}
            icon="⚙️"
            label="Settings"
          />
        </nav>

        <div style={{ marginTop: 'auto' }}>
          <button onClick={handleLogout} className="btn btn-ghost" style={{ width: '100%', justifyContent: 'flex-start', color: 'var(--error)' }}>
            <span>🚪</span> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Topbar */}
        <header className="topbar glass" style={{ 
          height: 'var(--header-height)', 
          padding: '0 2rem', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          borderBottom: '1px solid var(--border)'
        }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', color: 'var(--text-main)' }}>
              {activeView === 'tasks' && 'Dashboard'}
              {activeView === 'calendar' && 'Schedule'}
              {activeView === 'settings' && 'System Settings'}
            </h3>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ textAlign: 'right' }}>
              <p style={{ fontSize: '0.875rem', fontWeight: '600' }}>{user.name}</p>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{user.email}</p>
            </div>
            <div style={{ 
              width: '40px', 
              height: '40px', 
              borderRadius: 'var(--radius-full)', 
              background: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: '700',
              fontSize: '1.2rem'
            }}>
              {user.name.charAt(0)}
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main style={{ flex: 1, overflowY: 'auto', padding: '2rem' }}>
          <div className="animate-fade-in" style={{ maxWidth: '1200px', margin: '0 auto' }}>
            {activeView === 'tasks' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }}>
                <TodoList user={user} />
              </div>
            )}
            {activeView === 'calendar' && (
              <div className="glass-card">
                <CalendarView user={user} />
              </div>
            )}
            {activeView === 'settings' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                <div className="glass-card">
                  <h2 style={{ marginBottom: '1.5rem' }}>Personalization</h2>
                  <ThemeStore user={user} />
                </div>
                <div className="glass-card">
                  <h2 style={{ marginBottom: '1.5rem' }}>Security & MFA</h2>
                  <MfaSetup user={user} />
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}

function SidebarLink({ active, onClick, icon, label }) {
  return (
    <button 
      onClick={onClick}
      className={`btn ${active ? 'btn-primary' : 'btn-ghost'}`}
      style={{ 
        width: '100%', 
        justifyContent: 'flex-start', 
        padding: '0.75rem 1rem',
        fontSize: '0.9rem',
        background: active ? 'var(--primary)' : 'transparent'
      }}
    >
      <span style={{ fontSize: '1.2rem' }}>{icon}</span>
      <span style={{ marginLeft: '0.75rem' }}>{label}</span>
    </button>
  )
}

export default App
