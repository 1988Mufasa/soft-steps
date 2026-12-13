import { afterEach, describe, expect, it } from 'vitest'
import {
  createOnDeviceSpeechRecognition,
  ON_DEVICE_SPEECH_UNAVAILABLE_COPY,
  supportsOnDeviceSpeechRecognition,
} from './speechRecognition'

type WinRecog = {
  SpeechRecognition?: unknown
  webkitSpeechRecognition?: unknown
}

function withSpeechCtor(Ctor: unknown | undefined, run: () => void) {
  const w = window as unknown as WinRecog
  const prev = w.SpeechRecognition
  const prevWebkit = w.webkitSpeechRecognition
  w.SpeechRecognition = Ctor
  w.webkitSpeechRecognition = undefined
  try {
    run()
  } finally {
    w.SpeechRecognition = prev
    w.webkitSpeechRecognition = prevWebkit
  }
}

afterEach(() => {
  withSpeechCtor(undefined, () => {
    /* ensure cleaned between tests when previous left a stub */
  })
})

describe('on-device speech recognition', () => {
  it('honest copy names on-device requirement and refuses cloud', () => {
    expect(ON_DEVICE_SPEECH_UNAVAILABLE_COPY).toMatch(/on-device/i)
    expect(ON_DEVICE_SPEECH_UNAVAILABLE_COPY).toMatch(/cloud/i)
  })

  it('reports unsupported when SpeechRecognition is missing', () => {
    withSpeechCtor(undefined, () => {
      expect(supportsOnDeviceSpeechRecognition()).toBe(false)
      expect(createOnDeviceSpeechRecognition()).toBeNull()
    })
  })

  it('disables when the engine has no processLocally (cloud-capable engines)', () => {
    class CloudOnlyRecog {
      start() {}
      stop() {}
      onresult = null
      onerror = null
      onend = null
      lang = ''
      continuous = false
      interimResults = false
    }
    withSpeechCtor(CloudOnlyRecog, () => {
      expect(supportsOnDeviceSpeechRecognition()).toBe(false)
      expect(createOnDeviceSpeechRecognition()).toBeNull()
    })
  })

  it('enables only with processLocally locked on', () => {
    class OnDeviceRecog {
      processLocally = false
      start() {}
      stop() {}
      onresult = null
      onerror = null
      onend = null
      lang = ''
      continuous = false
      interimResults = false
    }
    withSpeechCtor(OnDeviceRecog, () => {
      expect(supportsOnDeviceSpeechRecognition()).toBe(true)
      const recog = createOnDeviceSpeechRecognition()
      expect(recog).not.toBeNull()
      expect(recog?.processLocally).toBe(true)
    })
  })
})
