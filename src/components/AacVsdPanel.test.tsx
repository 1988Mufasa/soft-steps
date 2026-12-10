import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AacVsdPanel } from './AacVsdPanel'

describe('AacVsdPanel edit gate', () => {
  it('hides upload / edit until grown-up allowEdit is true', () => {
    const onSave = vi.fn()
    const onRequest = vi.fn()
    render(
      <AacVsdPanel
        customScenes={[]}
        buttons={[]}
        allowEdit={false}
        onRequestEdit={onRequest}
        onActivateSuggestion={() => undefined}
        onSpeakHotspot={() => undefined}
        onSaveCustom={onSave}
        onClose={() => undefined}
      />,
    )
    expect(screen.queryByTestId('vsd-upload')).not.toBeInTheDocument()
    expect(screen.getByTestId('vsd-request-edit')).toBeInTheDocument()
    screen.getByTestId('vsd-request-edit').click()
    expect(onRequest).toHaveBeenCalled()
  })

  it('shows upload when allowEdit is true after grown-up unlock', () => {
    render(
      <AacVsdPanel
        customScenes={[]}
        buttons={[]}
        allowEdit
        onActivateSuggestion={() => undefined}
        onSpeakHotspot={() => undefined}
        onSaveCustom={() => undefined}
        onClose={() => undefined}
      />,
    )
    expect(screen.getByTestId('vsd-upload')).toBeInTheDocument()
    expect(screen.queryByTestId('vsd-request-edit')).not.toBeInTheDocument()
  })
})
