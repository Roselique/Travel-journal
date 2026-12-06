import { useRef, useState } from 'react'
import MapTab from './components/MapTab'
import ActivitiesTab from './components/ActivitiesTab'
import DayPlanningTab from './components/DayPlanningTab'
import { exportBackup, importBackup } from './lib/backup'

type Tab = 'map' | 'activities' | 'dayplan'

const TABS: { id: Tab; label: string }[] = [
  { id: 'map', label: '🌍 Map' },
  { id: 'activities', label: '🗓️ Activities' },
  { id: 'dayplan', label: '📅 Day Planning' },
]

function App() {
  const [tab, setTab] = useState<Tab>('map')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [importError, setImportError] = useState('')

  return (
    <div className="app">
      <header className="app-header">
        <h1>Travel Journal</h1>
        <nav className="tab-nav">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`tab-btn ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <div className="backup-controls">
          <button type="button" className="small" onClick={exportBackup}>
            Export data
          </button>
          <button
            type="button"
            className="small"
            onClick={() => fileInputRef.current?.click()}
          >
            Import data
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="visually-hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              setImportError('')
              try {
                await importBackup(file)
              } catch (err) {
                setImportError(
                  err instanceof Error ? err.message : 'Import failed.',
                )
              }
            }}
          />
          {importError && <span className="import-error">{importError}</span>}
        </div>
      </header>

      <main className="app-main">
        {tab === 'map' && <MapTab />}
        {tab === 'activities' && <ActivitiesTab />}
        {tab === 'dayplan' && <DayPlanningTab />}
      </main>
    </div>
  )
}

export default App
