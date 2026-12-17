import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  Bell,
  Check,
  CircleUserRound,
  Database,
  LogOut,
  Moon,
  Play,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Sun,
  UserRound,
} from 'lucide-react'
import type { Theme } from '@/types'
import { appConfig } from '@/lib/config'
import { clearDemoState } from '@/lib/data'
import { readStore, writeStore } from '@/lib/data/localStore'
import { useAuth } from '@/features/auth/auth-context'
import { useTheme } from '@/hooks/useTheme'
import { useToast } from '@/features/toast/toast-context'
import { Avatar } from '@/components/ui/Avatar'
import { authInputClass } from '@/features/auth/auth-form'
import {
  PLAYBACK_SPEED_OPTIONS,
  getDefaultPlaybackRate,
  getNotificationPrefs,
  setDefaultPlaybackRate,
  setNotificationPrefs,
  type NotificationPrefs,
} from '@/features/settings/prefs'

function Section({
  icon,
  title,
  description,
  children,
  testId,
}: {
  icon: ReactNode
  title: string
  description?: string
  children: ReactNode
  testId?: string
}) {
  return (
    <section
      data-testid={testId}
      className="border-border bg-elevated rounded-2xl border p-4 sm:p-6"
    >
      <div className="flex items-start gap-3">
        <span className="bg-chip text-text mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full">
          {icon}
        </span>
        <div className="min-w-0">
          <h2 className="text-text text-lg leading-6 font-medium">{title}</h2>
          {description && (
            <p className="text-text-secondary mt-1 text-sm leading-5">{description}</p>
          )}
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  )
}

function Toggle({
  checked,
  onChange,
  label,
  description,
  testId,
  disabled = false,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  description?: string
  testId?: string
  disabled?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className={`text-sm font-medium ${disabled ? 'text-text-secondary' : 'text-text'}`}>
          {label}
        </p>
        {description && (
          <p className="text-text-secondary mt-0.5 text-xs leading-5">{description}</p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        data-testid={testId}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
          checked ? 'bg-link' : 'bg-border'
        }`}
      >
        <span
          aria-hidden="true"
          className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  )
}

function Row({ label, value, testId }: { label: string; value: ReactNode; testId?: string }) {
  return (
    <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <dt className="text-text-secondary text-sm">{label}</dt>
      <dd className="text-text text-sm font-medium break-words sm:text-right" data-testid={testId}>
        {value}
      </dd>
    </div>
  )
}

/** /settings — account, appearance, playback, notifications and Supabase connection state. */
export function SettingsPage() {
  const { user, isDemo, signOut, updateProfile } = useAuth()
  const { theme, setTheme } = useTheme()
  const { showToast } = useToast()

  const [displayName, setDisplayName] = useState(user?.display_name ?? '')
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url ?? '')
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)

  const [autoplay, setAutoplay] = useState<boolean>(() => readStore('ui:autoplay', true))
  const [playbackRate, setPlaybackRate] = useState<number>(() => getDefaultPlaybackRate())
  const [notifications, setNotifications] = useState<NotificationPrefs>(() => getNotificationPrefs())

  useEffect(() => {
    setDisplayName(user?.display_name ?? '')
    setAvatarUrl(user?.avatar_url ?? '')
    setProfileError(null)
  }, [user?.id, user?.display_name, user?.avatar_url])

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault()
    setProfileError(null)
    if (!displayName.trim()) {
      setProfileError('Display name cannot be empty.')
      return
    }
    setSavingProfile(true)
    const result = await updateProfile({ displayName, avatarUrl })
    setSavingProfile(false)
    if (result.error) {
      setProfileError(result.error)
      return
    }
    showToast('Profile updated')
  }

  const handleTheme = (next: Theme) => {
    if (next === theme) return
    setTheme(next)
    showToast(next === 'dark' ? 'Dark theme on' : 'Light theme on')
  }

  const handleAutoplay = (next: boolean) => {
    setAutoplay(next)
    writeStore('ui:autoplay', next)
  }

  const handlePlaybackRate = (next: number) => {
    setPlaybackRate(next)
    setDefaultPlaybackRate(next)
    showToast(`Default speed set to ${next === 1 ? 'Normal' : `${next}x`}`)
  }

  const handleNotification = (key: keyof NotificationPrefs, value: boolean) => {
    const next = { ...notifications, [key]: value }
    setNotifications(next)
    setNotificationPrefs(next)
  }

  const handleResetDemo = () => {
    if (!window.confirm('Reset all Mewtube demo data in this browser? This removes your demo sign in, uploads, playlists, history and settings.')) {
      return
    }
    clearDemoState()
    showToast('Demo data reset')
    window.setTimeout(() => window.location.assign('/'), 300)
  }

  let supabaseHost = ''
  if (!isDemo) {
    try {
      supabaseHost = new URL(appConfig.supabaseUrl).host
    } catch {
      supabaseHost = appConfig.supabaseUrl
    }
  }

  return (
    <div
      data-testid="settings-page"
      className="mx-auto w-full max-w-3xl px-3 py-6 pb-16 sm:px-6 sm:py-8"
    >
      <div className="flex items-center gap-2.5">
        <Settings2 size={26} aria-hidden="true" className="text-text" />
        <h1 className="text-text text-2xl font-bold sm:text-3xl">Settings</h1>
      </div>
      <p className="text-text-secondary mt-1 text-sm">
        Manage your account, how Mewtube looks and plays, and your data connection.
      </p>

      <div className="mt-6 flex flex-col gap-4 sm:gap-5">
        {/* Account */}
        <Section
          icon={<CircleUserRound size={20} aria-hidden="true" />}
          title="Account"
          description="Your profile name and avatar appear on your comments, playlists and uploads."
          testId="settings-account"
        >
          {user ? (
            <form onSubmit={handleSaveProfile} className="flex flex-col gap-4" noValidate>
              <div className="flex items-center gap-3">
                <Avatar src={avatarUrl || user.avatar_url} name={displayName || user.display_name} size={56} />
                <div className="min-w-0">
                  <p className="text-text truncate text-base font-medium">{user.display_name}</p>
                  <p className="text-text-secondary truncate text-sm">{user.email}</p>
                  <p className="text-text-secondary mt-0.5 text-xs">
                    {isDemo ? 'Demo account · saved in this browser' : 'Supabase account'}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-sm font-medium text-text">
                  Display name
                  <input
                    type="text"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    maxLength={60}
                    autoComplete="name"
                    data-testid="settings-display-name"
                    className={authInputClass}
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-sm font-medium text-text">
                  Avatar image URL
                  <input
                    type="url"
                    value={avatarUrl}
                    onChange={(event) => setAvatarUrl(event.target.value)}
                    placeholder="https://example.com/avatar.jpg"
                    autoComplete="photo"
                    data-testid="settings-avatar-url"
                    className={authInputClass}
                  />
                </label>
              </div>

              {profileError && (
                <p role="alert" className="text-accent text-sm">
                  {profileError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                  to="/feed/you"
                  className="text-link inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
                >
                  <UserRound size={16} aria-hidden="true" />
                  Go to your page
                </Link>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void signOut().then(() => showToast('Signed out'))
                    }}
                    className="text-text hover:bg-hover flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium"
                  >
                    <LogOut size={18} aria-hidden="true" />
                    Sign out
                  </button>
                  <button
                    type="submit"
                    disabled={savingProfile}
                    data-testid="settings-save-profile"
                    className="bg-link flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
                  >
                    <Check size={18} aria-hidden="true" />
                    {savingProfile ? 'Saving…' : 'Save profile'}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div className="flex flex-col gap-4">
              <p className="text-text-secondary text-sm leading-5">
                You are signed out. Sign in to sync your likes, playlists, subscriptions and uploads
                under your own account.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/signin"
                  data-testid="settings-sign-in-link"
                  className="bg-link flex h-10 items-center justify-center rounded-full px-5 text-sm font-medium text-white hover:opacity-90"
                >
                  Sign in
                </Link>
                <Link
                  to="/signup"
                  className="bg-chip hover:bg-chip-hover text-text flex h-10 items-center justify-center rounded-full px-5 text-sm font-medium"
                >
                  Create account
                </Link>
              </div>
            </div>
          )}
        </Section>

        {/* Appearance */}
        <Section
          icon={<Sun size={20} aria-hidden="true" />}
          title="Appearance"
          description="Dark is the default. Your choice is saved in this browser."
          testId="settings-appearance"
        >
          <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Theme">
            {(
              [
                { id: 'dark', label: 'Dark theme', hint: 'Dim background, light text', icon: Moon },
                { id: 'light', label: 'Light theme', hint: 'White background, dark text', icon: Sun },
              ] as const
            ).map((option) => {
              const Icon = option.icon
              const active = theme === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  data-testid={`settings-theme-${option.id}`}
                  onClick={() => handleTheme(option.id)}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                    active
                      ? 'border-link bg-link/10'
                      : 'border-border hover:bg-hover'
                  }`}
                >
                  <span
                    className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
                      option.id === 'dark' ? 'bg-black text-white' : 'bg-white text-black ring-1 ring-border'
                    }`}
                  >
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-text block text-sm font-medium">{option.label}</span>
                    <span className="text-text-secondary block text-xs">{option.hint}</span>
                  </span>
                  {active && <Check size={18} className="text-link shrink-0" aria-hidden="true" />}
                </button>
              )
            })}
          </div>
        </Section>

        {/* Playback */}
        <Section
          icon={<Play size={20} aria-hidden="true" />}
          title="Playback"
          description="Defaults used by the watch page player. You can still change speed on any video."
          testId="settings-playback"
        >
          <div className="divide-divider divide-y">
            <Toggle
              checked={autoplay}
              onChange={handleAutoplay}
              label="Autoplay next video"
              description="When a video ends, play the next queued video or the next recommendation."
              testId="settings-autoplay"
            />
            <div className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
              <div>
                <p className="text-text text-sm font-medium">Default playback speed</p>
                <p className="text-text-secondary mt-0.5 text-xs leading-5">
                  Applied when a video player opens.
                </p>
              </div>
              <select
                value={playbackRate}
                onChange={(event) => handlePlaybackRate(Number(event.target.value))}
                aria-label="Default playback speed"
                data-testid="settings-playback-speed"
                className="border-border bg-search text-text focus:border-link h-10 w-full rounded-lg border px-3 text-sm outline-none sm:w-36"
              >
                {PLAYBACK_SPEED_OPTIONS.map((value) => (
                  <option key={value} value={value}>
                    {value === 1 ? 'Normal' : `${value}x`}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Section>

        {/* Notifications */}
        <Section
          icon={<Bell size={20} aria-hidden="true" />}
          title="Notifications"
          description="Choose what shows in your Mewtube notifications. These preferences are saved in this browser."
          testId="settings-notifications"
        >
          <div className="divide-divider divide-y">
            <Toggle
              checked={notifications.subscriptions}
              onChange={(value) => handleNotification('subscriptions', value)}
              label="New uploads from subscriptions"
              description="Show new videos from channels you follow in the notifications list."
              testId="settings-notify-subscriptions"
            />
            <Toggle
              checked={notifications.comments}
              onChange={(value) => handleNotification('comments', value)}
              label="Likes and replies on your comments"
              description="Show activity on comments and videos you posted."
              testId="settings-notify-comments"
            />
            <Toggle
              checked={notifications.email}
              onChange={(value) => handleNotification('email', value)}
              label="Email updates"
              description={
                isDemo
                  ? 'Not sent in demo mode. Connect Supabase and add an email provider to send mail.'
                  : 'Saved as a preference. Mewtube does not send email itself; use your Supabase email settings.'
              }
              testId="settings-notify-email"
            />
          </div>
        </Section>

        {/* Supabase connection */}
        <Section
          icon={isDemo ? <Database size={20} aria-hidden="true" /> : <ShieldCheck size={20} aria-hidden="true" />}
          title="Supabase connection"
          description="Mewtube runs in demo mode with no setup. Add your own Supabase project when you want real accounts and shared data."
          testId="settings-connection"
        >
          <div
            className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium ${
              isDemo ? 'bg-chip text-text' : 'bg-link/10 text-link'
            }`}
          >
            <span
              aria-hidden="true"
              className={`size-2.5 rounded-full ${isDemo ? 'bg-text-secondary' : 'bg-link'}`}
            />
            <span data-testid="settings-connection-status">
              {isDemo ? 'Demo mode · Supabase not connected' : 'Connected to Supabase'}
            </span>
          </div>

          <dl className="divide-divider mt-3 divide-y">
            <Row label="Data mode" value={isDemo ? 'Demo (bundled data + localStorage)' : 'Supabase'} />
            <Row
              label="Project"
              value={isDemo ? 'Not set' : supabaseHost}
              testId="settings-connection-host"
            />
            <Row
              label="Sign in method"
              value={isDemo ? 'Local demo session' : 'Supabase email and password'}
            />
            <Row
              label="Environment variables"
              value={
                isDemo ? (
                  'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are not set'
                ) : (
                  'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set'
                )
              }
            />
          </dl>

          {isDemo && (
            <div className="bg-chip mt-4 rounded-xl px-4 py-3 text-xs leading-5">
              <p className="text-text font-medium">Connect your own project</p>
              <ol className="text-text-secondary mt-1.5 list-decimal space-y-1 pl-4">
                <li>Run <code>supabase/schema.sql</code>, <code>supabase/seed.sql</code> and <code>supabase/storage.sql</code> in the Supabase SQL Editor.</li>
                <li>Copy <code>.env.example</code> to <code>.env</code> and set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>.</li>
                <li>Restart the dev server or rebuild. Mewtube switches to Supabase mode automatically.</li>
              </ol>
              <a
                href="https://github.com/sorryimbusybro/mewtube/blob/main/docs/SUPABASE.md"
                target="_blank"
                rel="noreferrer"
                className="text-link mt-2 inline-block font-medium hover:underline"
              >
                Read the Supabase setup guide
              </a>
            </div>
          )}
        </Section>

        {/* Demo data */}
        {isDemo && (
          <Section
            icon={<RotateCcw size={20} aria-hidden="true" />}
            title="Demo data"
            description="Demo state lives in this browser only. Reset it to start fresh with the bundled videos and channels."
            testId="settings-demo-data"
          >
            <button
              type="button"
              onClick={handleResetDemo}
              data-testid="settings-reset-demo"
              className="border-accent/50 text-accent hover:bg-accent/10 flex h-10 items-center gap-2 rounded-full border px-5 text-sm font-medium"
            >
              <RotateCcw size={18} aria-hidden="true" />
              Reset demo data
            </button>
          </Section>
        )}
      </div>
    </div>
  )
}
