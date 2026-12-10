import { describe, expect, it, vi } from 'vitest'

describe('speakText latency path', () => {
  it('kicks speechSynthesis without a multi-frame delay floor', async () => {
    const speak = vi.fn()
    const cancel = vi.fn()
    const getVoices = vi.fn(() => [{ name: 'Test', lang: 'en-US', localService: true, default: true, voiceURI: 'test' }])
    vi.stubGlobal('speechSynthesis', {
      speak,
      cancel,
      getVoices,
      paused: false,
      resume: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })
    vi.stubGlobal(
      'SpeechSynthesisUtterance',
      class {
        text = ''
        lang = ''
        pitch = 1
        rate = 1
        volume = 1
        voice: unknown = null
        onerror: ((ev: unknown) => void) | null = null
        constructor(text: string) {
          this.text = text
        }
      },
    )

    const { speakText } = await import('./calmAudio')
    speakText('want', true, { pitch: 1, rate: 1, volume: 1 })
    await Promise.resolve()
    await Promise.resolve()
    expect(cancel).toHaveBeenCalled()
    expect(speak).toHaveBeenCalled()
    vi.unstubAllGlobals()
  })
})
