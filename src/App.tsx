import { Navigate, Route, Routes } from 'react-router-dom'
import { A11yShell } from './components/A11yShell'
import { CiScreenshotBootstrap } from './components/CiScreenshotBootstrap'
import { TalkAac } from './pages/care/TalkAac'
import { AacEditor } from './pages/care/AacEditor'
import { ParentGate } from './pages/ParentGate'
import { ParentDashboard } from './pages/ParentDashboard'
import { Privacy } from './pages/Privacy'

/**
 * Soft Steps is an AAC communication device.
 * Kids always land on Talk. Legacy care/learning routes redirect home (use Regulate / First–Then on Talk).
 */
export default function App() {
  return (
    <div className="app-shell">
      <A11yShell>
        <CiScreenshotBootstrap />
        <Routes>
          <Route path="/" element={<TalkAac />} />
          <Route path="/talk" element={<Navigate to="/" replace />} />
          <Route path="/talk/edit" element={<AacEditor />} />

          <Route path="/parent" element={<ParentGate />} />
          <Route path="/parent/dashboard" element={<ParentDashboard />} />
          <Route path="/privacy" element={<Privacy />} />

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
      </A11yShell>
    </div>
  )
}
