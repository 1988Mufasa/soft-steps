import { SecureStorageNotice } from './components/SecureStorageStatus'
import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { A11yShell } from './components/A11yShell'
import { CiScreenshotBootstrap } from './components/CiScreenshotBootstrap'
import { StrictLockRouteGuard } from './components/StrictLockRouteGuard'
import { ParentSessionGate } from './hooks/useParentSessionGuard'
import { TalkAac } from './pages/care/TalkAac'

const AacEditor = lazy(() =>
  import('./pages/care/AacEditor').then((m) => ({ default: m.AacEditor })),
)
const ParentGate = lazy(() =>
  import('./pages/ParentGate').then((m) => ({ default: m.ParentGate })),
)
const ParentDashboard = lazy(() =>
  import('./pages/ParentDashboard').then((m) => ({ default: m.ParentDashboard })),
)
const Privacy = lazy(() => import('./pages/Privacy').then((m) => ({ default: m.Privacy })))

function RouteFallback() {
  return (
    <p className="fine-print" role="status" aria-live="polite">
      Loading…
    </p>
  )
}

/**
 * Soft Steps is an AAC communication device.
 * Kids always land on Talk. Legacy care/learning routes redirect home (use Regulate / First–Then on Talk).
 * Caregiver / admin surfaces are code-split so the Talk board stays lean.
 */
export default function App() {
  return (
    <div className="app-shell">
      <A11yShell>
        <CiScreenshotBootstrap />
        <SecureStorageNotice />
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<TalkAac />} />
            <Route path="/talk" element={<Navigate to="/" replace />} />
            <Route
              path="/talk/edit"
              element={
                <StrictLockRouteGuard>
                  <AacEditor />
                </StrictLockRouteGuard>
              }
            />

            <Route
              path="/parent"
              element={
                <StrictLockRouteGuard>
                  <ParentGate />
                </StrictLockRouteGuard>
              }
            />
            <Route
              path="/parent/dashboard"
              element={
                <StrictLockRouteGuard>
                  <ParentDashboard />
                </StrictLockRouteGuard>
              }
            />
            <Route
              path="/privacy"
              element={
                <StrictLockRouteGuard>
                  <ParentSessionGate>
                    <Privacy />
                  </ParentSessionGate>
                </StrictLockRouteGuard>
              }
            />

            {/* Former care / learning / hub surfaces → Talk (AAC-only) */}
            <Route path="/meltdown" element={<Navigate to="/" replace />} />
            <Route path="/calm" element={<Navigate to="/" replace />} />
            <Route path="/check-in" element={<Navigate to="/" replace />} />
            <Route path="/feelings" element={<Navigate to="/" replace />} />
            <Route path="/schedule" element={<Navigate to="/" replace />} />
            <Route path="/schedule/*" element={<Navigate to="/" replace />} />
            <Route path="/stories" element={<Navigate to="/" replace />} />
            <Route path="/hub" element={<Navigate to="/" replace />} />
            <Route path="/abc" element={<Navigate to="/" replace />} />
            <Route path="/shapes" element={<Navigate to="/" replace />} />
            <Route path="/colors" element={<Navigate to="/" replace />} />
            <Route path="/numbers" element={<Navigate to="/" replace />} />
            <Route path="/signs" element={<Navigate to="/" replace />} />
            <Route path="/foods" element={<Navigate to="/" replace />} />
            <Route path="/online" element={<Navigate to="/" replace />} />
            <Route path="/online/*" element={<Navigate to="/" replace />} />
            <Route path="/videos" element={<Navigate to="/" replace />} />
            <Route path="/interest" element={<Navigate to="/" replace />} />
            <Route path="/friends" element={<Navigate to="/" replace />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </A11yShell>
    </div>
  )
}
