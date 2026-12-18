import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { ToastProvider } from '@/features/toast/ToastProvider'
import { AppShell } from '@/components/layout/AppShell'
import { HomePage } from '@/pages/HomePage'
import { ResultsPage } from '@/pages/ResultsPage'
import { WatchPage } from '@/pages/WatchPage'
import { FeedPage } from '@/pages/FeedPage'
import { ComingSoonPage } from '@/pages/ComingSoonPage'
import { ChannelPage, HandleRoutePage } from '@/pages/ChannelPage'
import { UploadPage } from '@/pages/UploadPage'
import { HistoryPage } from '@/pages/HistoryPage'
import { LibraryPage } from '@/pages/LibraryPage'
import { PlaylistsPage } from '@/pages/PlaylistsPage'
import { PlaylistDetailPage } from '@/pages/PlaylistDetailPage'
import { SubscriptionsPage } from '@/pages/SubscriptionsPage'
import { YouPage } from '@/pages/YouPage'
import { NotificationsPage } from '@/pages/NotificationsPage'
import { ShortsPage } from '@/pages/ShortsPage'
import { SignInPage } from '@/pages/SignInPage'
import { SignUpPage } from '@/pages/SignUpPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { InfoPage } from '@/pages/InfoPage'
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'

/** Scroll to the top when the route (path or query) changes. */
function ScrollToTop() {
  const { pathname, search } = useLocation()
  useEffect(() => {
    if (window.location.hash) return
    window.scrollTo({ top: 0 })
  }, [pathname, search])
  return null
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <ScrollToTop />
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<HomePage />} />
              <Route path="results" element={<ResultsPage />} />
              <Route path="watch" element={<WatchPage />} />
              <Route path="feed/:section" element={<FeedPage />} />
              <Route path="feed/subscriptions" element={<SubscriptionsPage />} />
              <Route path="feed/you" element={<YouPage />} />
              <Route path="feed/history" element={<HistoryPage />} />
              <Route path="feed/playlists" element={<PlaylistsPage />} />
              <Route path="feed/notifications" element={<NotificationsPage />} />
              <Route path="you" element={<YouPage />} />
              <Route path="history" element={<HistoryPage />} />
              <Route path="library" element={<LibraryPage />} />
              <Route path="playlists" element={<PlaylistsPage />} />
              <Route path="playlist" element={<PlaylistDetailPage />} />
              <Route path="playlist/:playlistId" element={<PlaylistDetailPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="upload" element={<UploadPage />} />
              <Route path="signin" element={<SignInPage />} />
              <Route path="signup" element={<SignUpPage />} />
              <Route path="forgot-password" element={<ForgotPasswordPage />} />
              <Route path="reset-password" element={<ResetPasswordPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="about" element={<InfoPage slug="about" />} />
              <Route path="press" element={<InfoPage slug="press" />} />
              <Route path="copyright" element={<InfoPage slug="copyright" />} />
              <Route path="contact" element={<InfoPage slug="contact" />} />
              <Route path="creators" element={<InfoPage slug="creators" />} />
              <Route path="advertise" element={<InfoPage slug="advertise" />} />
              <Route path="developers" element={<InfoPage slug="developers" />} />
              <Route path="terms" element={<InfoPage slug="terms" />} />
              <Route path="privacy" element={<InfoPage slug="privacy" />} />
              <Route path="policy" element={<InfoPage slug="policy" />} />
              <Route path="how-it-works" element={<InfoPage slug="how-it-works" />} />
              <Route path="test-features" element={<InfoPage slug="test-features" />} />
              <Route path="channel/:channelId" element={<ChannelPage />} />
              <Route path="shorts" element={<ShortsPage />} />
              <Route path="shorts/:shortId" element={<ShortsPage />} />
              <Route path="coming-soon" element={<ComingSoonPage />} />
              <Route path="reports" element={<ComingSoonPage preset="reports" />} />
              <Route path="help" element={<ComingSoonPage preset="help" />} />
              <Route path="*" element={<HandleRoutePage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  )
}
