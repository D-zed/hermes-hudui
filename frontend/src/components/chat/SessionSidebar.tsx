import { useState, useRef, useEffect } from 'react'
import { useTranslation } from '../../i18n'

interface Profile {
  name: string
  model: string
  is_default: boolean
}

interface SessionSummary {
  id: string
  title: string
  backend_type: string
  is_active: boolean
  profile?: string
  message_count?: number
}

interface SessionSidebarProps {
  sessions: SessionSummary[]
  activeSessionId: string | null
  onSelect: (sessionId: string) => void
  onCreate: (profile: string) => void
  onDelete: (sessionId: string) => void
  loading?: boolean
}

export default function SessionSidebar({
  sessions,
  activeSessionId,
  onSelect,
  onCreate,
  onDelete,
  loading,
}: SessionSidebarProps) {
  const { t } = useTranslation()
  const [showDropdown, setShowDropdown] = useState(false)
  const [selectedProfile, setSelectedProfile] = useState<string>('')
  const [profiles, setProfiles] = useState<Profile[]>([])
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Fetch profiles list
  useEffect(() => {
    fetch('/api/profiles')
      .then(r => r.json())
      .then(d => {
        setProfiles(d.profiles || [])
        // Default to first non-default profile or 'default'
        const nonDefault = d.profiles?.find((p: Profile) => !p.is_default)
        setSelectedProfile(nonDefault?.name || d.profiles?.[0]?.name || 'default')
      })
      .catch(() => setProfiles([]))
  }, [])

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false)
      }
    }
    if (showDropdown) {
      document.addEventListener('mousedown', handler)
    }
    return () => document.removeEventListener('mousedown', handler)
  }, [showDropdown])

  const handleCreate = () => {
    if (selectedProfile) {
      onCreate(selectedProfile)
    }
    setShowDropdown(false)
  }

  return (
    <div
      className="h-full flex flex-col"
      style={{ borderRight: '1px solid var(--hud-border)', background: 'var(--hud-bg-panel)' }}
    >
      {/* Header */}
      <div
        className="px-3 py-2 border-b"
        style={{ borderColor: 'var(--hud-border)' }}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] uppercase tracking-widest" style={{ color: 'var(--hud-text-dim)' }}>
            {t('sessions.title')}
          </span>
          {/* Profile dropdown + create button */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              disabled={loading}
              className="text-[10px] px-1 py-0.5 cursor-pointer mr-1"
              style={{
                background: 'var(--hud-bg-hover)',
                color: 'var(--hud-text)',
                border: '1px solid var(--hud-border)',
              }}
              title="Select profile"
            >
              {selectedProfile || 'profile ▼'}
            </button>
            {showDropdown && (
              <div
                className="absolute right-0 top-full mt-1 z-50 min-w-[120px]"
                style={{
                  background: 'var(--hud-bg-panel)',
                  border: '1px solid var(--hud-border)',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                }}
              >
                {profiles.map(p => (
                  <button
                    key={p.name}
                    onClick={() => setSelectedProfile(p.name)}
                    className="w-full px-3 py-1.5 text-left cursor-pointer text-[11px]"
                    style={{
                      background: selectedProfile === p.name ? 'var(--hud-bg-hover)' : 'transparent',
                      color: 'var(--hud-text)',
                    }}
                  >
                    {p.name} {p.is_default ? '(default)' : ''}
                  </button>
                ))}
                <div className="border-t mx-1 my-1" style={{ borderColor: 'var(--hud-border)' }} />
                <button
                  onClick={handleCreate}
                  className="w-full px-3 py-1.5 text-left cursor-pointer text-[11px] font-bold"
                  style={{
                    background: 'var(--hud-primary)',
                    color: 'var(--hud-bg-deep)',
                  }}
                >
                  + {t('chat.newSession')}
                </button>
              </div>
            )}
          </div>
          {!showDropdown && (
            <button
              onClick={() => selectedProfile && onCreate(selectedProfile)}
              disabled={loading}
              className="text-[11px] px-2 py-0.5 cursor-pointer"
              style={{
                background: 'var(--hud-primary)',
                color: 'var(--hud-bg-deep)',
                opacity: loading ? 0.5 : 1,
              }}
            >
              + {t('chat.newSession')}
            </button>
          )}
        </div>
      </div>

      {/* Session list */}
      <div className="flex-1 overflow-y-auto">
        {/* Only show active sessions */}
        {(() => {
          const activeSessions = sessions.filter(s => s.is_active)
          if (activeSessions.length === 0) {
            return (
              <div className="p-3 text-[12px]" style={{ color: 'var(--hud-text-dim)' }}>
                {t('sessions.noSessions')}
              </div>
            )
          }
          return activeSessions.map((session) => (
            <button
              key={session.id}
              onClick={() => onSelect(session.id)}
              className="w-full px-3 py-2 text-left cursor-pointer flex items-center justify-between"
              style={{
                background: activeSessionId === session.id ? 'var(--hud-bg-hover)' : 'transparent',
                borderLeft: activeSessionId === session.id ? '2px solid var(--hud-primary)' : '2px solid transparent',
              }}
            >
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-bold flex items-center gap-1" style={{ color: 'var(--hud-text)' }}>
                  <span className="truncate">{session.title}</span>
                  {session.profile && (
                    <span className="text-[9px] px-1 py-0.5 rounded shrink-0" style={{ background: 'var(--hud-bg-hover)', color: 'var(--hud-text-dim)' }}>
                      {session.profile}
                    </span>
                  )}
                </div>
                <div className="text-[11px] flex items-center gap-1" style={{ color: 'var(--hud-text-dim)' }}>
                  <span
                    style={{
                      color: session.backend_type === 'direct' ? 'var(--hud-success)' : 'var(--hud-warning)',
                    }}
                  >
                    ●
                  </span>
                  {session.backend_type}
                  {!session.is_active && ` (${t('sessions.ended')})`}
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  const hasMessages = (session as any).message_count > 0
                  if (!hasMessages || window.confirm(`删除「${session.title}」？聊天记录将无法恢复。`)) {
                    onDelete(session.id)
                  }
                }}
                className="text-[11px] px-2 py-1 shrink-0 hover:opacity-80"
                style={{ color: 'var(--hud-error)' }}
                title="Delete session"
              >
                ✕
              </button>
            </button>
          ))
        })()}
      </div>
    </div>
  )
}
