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
import { NotFoundPage } from '@/pages/NotFoundPage'

/** Scroll to the top when the route (path or query) changes. */
function ScrollToTop() {
  const { pathname, search } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname, search])
  return null
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<HomePage />} />
              <Route path="results" element={<ResultsPage />} />
              <Route path="watch" element={<WatchPage />} />
              <Route path="feed/:section" element={<FeedPage />} />
              <Route path="playlist" element={<ComingSoonPage preset="playlist" />} />
              <Route path="shorts" element={<ComingSoonPage preset="shorts" />} />
              <Route path="upload" element={<ComingSoonPage preset="upload" />} />
              <Route path="channel/:channelId" element={<ComingSoonPage preset="channel" />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  )
}
