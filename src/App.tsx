import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { A11yShell } from './components/A11yShell'
import { SessionGate } from './components/SessionGate'
import { MeltdownMode } from './pages/care/MeltdownMode'
import { CalmToolkit } from './pages/care/CalmToolkit'
import { FeelingsCheckIn } from './pages/care/FeelingsCheckIn'
import { AacEmotionCheckIn } from './pages/care/AacEmotionCheckIn'
import { RoutineActive } from './pages/care/RoutineActive'
import { FirstThenBoard } from './pages/care/FirstThenBoard'
import { RoutineBuilder } from './pages/care/RoutineBuilder'
import { SocialStories } from './pages/care/SocialStories'
import { TalkAac } from './pages/care/TalkAac'
import { AacEditor } from './pages/care/AacEditor'
import { ParentGate } from './pages/ParentGate'
import { ParentDashboard } from './pages/ParentDashboard'
import { Privacy } from './pages/Privacy'
import { useApp } from './store/AppContext'
import type { CareModuleId } from './types'

function GuardedCare({ id, children }: { id: CareModuleId; children: ReactNode }) {
  const { settings } = useApp()
  if (!settings.enabledCareModules[id]) return <Navigate to="/" replace />
  return <SessionGate>{children}</SessionGate>
}

/**
 * Soft Steps is an AAC communication device.
 * Kids always land on Talk. Learning-game routes redirect home.
 */
export default function App() {
  return (
    <div className="app-shell">
      <A11yShell>
        <Routes>
          <Route path="/" element={<TalkAac />} />
          <Route path="/talk" element={<Navigate to="/" replace />} />
          <Route path="/talk/edit" element={<AacEditor />} />

          <Route path="/meltdown" element={<MeltdownMode />} />
          <Route
            path="/calm"
            element={
              <GuardedCare id="calm">
                <CalmToolkit />
              </GuardedCare>
            }
          />
          <Route
            path="/check-in"
            element={
              <GuardedCare id="checkin">
                <AacEmotionCheckIn />
              </GuardedCare>
            }
          />
          <Route
            path="/feelings"
            element={
              <GuardedCare id="feelings">
                <FeelingsCheckIn />
              </GuardedCare>
            }
          />
          <Route
            path="/schedule"
            element={
              <GuardedCare id="schedule">
                <RoutineActive />
              </GuardedCare>
            }
          />
          <Route
            path="/schedule/board"
            element={
              <GuardedCare id="schedule">
                <FirstThenBoard />
              </GuardedCare>
            }
          />
          <Route
            path="/schedule/builder"
            element={
              <GuardedCare id="schedule">
                <RoutineBuilder />
              </GuardedCare>
            }
          />
          <Route
            path="/stories"
            element={
              <GuardedCare id="stories">
                <SocialStories />
              </GuardedCare>
            }
          />

          <Route path="/parent" element={<ParentGate />} />
          <Route path="/parent/dashboard" element={<ParentDashboard />} />
          <Route path="/privacy" element={<Privacy />} />

          {/* Former learning / hub / games surfaces → Talk */}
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
