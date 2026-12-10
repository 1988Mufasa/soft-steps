import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { readCiScreenshotTarget } from '../ciScreenshot'
import { openParentSession } from '../security/parentSession'

/**
 * Routes CI screenshot launches to caregiver Settings without changing product paths.
 * Only runs when soft-steps-ci / ?ci= is set by the simulator script.
 */
export function CiScreenshotBootstrap() {
  const navigate = useNavigate()

  useEffect(() => {
    const target = readCiScreenshotTarget()
    if (target !== 'settings') return
    openParentSession()
    navigate('/parent/dashboard', { replace: true })
  }, [navigate])

  return null
}
