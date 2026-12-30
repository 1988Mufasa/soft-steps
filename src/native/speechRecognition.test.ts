import { afterEach, describe, expect, it } from 'vitest'
import {
  confirmOnDeviceSpeechAvailable,
  createOnDeviceSpeechRecognition,
  ON_DEVICE_SPEECH_UNAVAILABLE_COPY,
  supportsOnDeviceSpeechRecognition,
} from './speechRecognition'

type WinRecog = {
  SpeechRecognition?: unknown
  webkitSpeechRecognition?: unknown
}

function withSpeechCtor(Ctor: unknown | undefined, run: () => void | Promise<void>) {
  const w = window as unknown as WinRecog
  const prev = w.SpeechRecognition
  const prevWebkit = w.webkitSpeechRecognition
  w.SpeechRecognition = Ctor
  w.webkitSpeechRecognition = undefined
  return Promise.resolve()
    .then(() => run())
    .finally(() => {
      w.SpeechRecognition = prev
      w.webkitSpeechRecognition = prevWebkit
    })
}

afterEach(() => {
  void withSpeechCtor(undefined, () => {
    /* ensure cleaned between tests when previous left a stub */
  })
})

describe('on-device speech recognition', () => {
  it('honest copy names on-device requirement and refuses cloud', () => {
    expect(ON_DEVICE_SPEECH_UNAVAILABLE_COPY).toMatch(/on-device/i)
    expect(ON_DEVICE_SPEECH_UNAVAILABLE_COPY).toMatch(/cloud/i)
  })

  it('reports unsupported when SpeechRecognition is missing', async () => {
    await withSpeechCtor(undefined, async () => {
      expect(supportsOnDeviceSpeechRecognition()).toBe(false)
      expect(createOnDeviceSpeechRecognition()).toBeNull()
      expect(await confirmOnDeviceSpeechAvailable()).toBe(false)
    })
  })

  it('disables when the engine has no processLocally (cloud-capable engines)', async () => {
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
    await withSpeechCtor(CloudOnlyRecog, async () => {
      expect(supportsOnDeviceSpeechRecognition()).toBe(false)
      expect(createOnDeviceSpeechRecognition()).toBeNull()
      expect(await confirmOnDeviceSpeechAvailable()).toBe(false)
    })
  })

  it('refuses when processLocally is present but the engine ignores the flag', async () => {
    class IgnoredFlagRecog {
      start() {}
      stop() {}
      onresult = null
      onerror = null
      onend = null
      lang = ''
      continuous = false
      interimResults = false
    }
    Object.defineProperty(IgnoredFlagRecog.prototype, 'processLocally', {
      configurable: true,
      enumerable: true,
      get() {
        return false
      },
      set() {
        /* ignore assignment — cloud engine pretending to support the flag */
      },
    })
    await withSpeechCtor(IgnoredFlagRecog, async () => {
      expect(supportsOnDeviceSpeechRecognition()).toBe(false)
      expect(createOnDeviceSpeechRecognition()).toBeNull()
      expect(await confirmOnDeviceSpeechAvailable()).toBe(false)
    })
  })

  it('enables only with processLocally locked on', async () => {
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
    await withSpeechCtor(OnDeviceRecog, async () => {
      expect(supportsOnDeviceSpeechRecognition()).toBe(true)
      const recog = createOnDeviceSpeechRecognition()
      expect(recog).not.toBeNull()
      expect(recog?.processLocally).toBe(true)
      expect(await confirmOnDeviceSpeechAvailable()).toBe(true)
    })
  })

  it('requires SpeechRecognition.available processLocally when the API exists', async () => {
    class AvailableRecog {
      static available = async (opts: { langs: string[]; processLocally?: boolean }) => {
        expect(opts.processLocally).toBe(true)
        return 'unavailable' as const
      }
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
    await withSpeechCtor(AvailableRecog, async () => {
      expect(supportsOnDeviceSpeechRecognition()).toBe(true)
      expect(await confirmOnDeviceSpeechAvailable('en-US')).toBe(false)
    })

    class ReadyRecog {
      static available = async () => 'available' as const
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
    await withSpeechCtor(ReadyRecog, async () => {
      expect(await confirmOnDeviceSpeechAvailable('en-US')).toBe(true)
    })
  })

  it('still queries available() under Vitest even when navigator.webdriver is set', async () => {
    const prev = navigator.webdriver
    Object.defineProperty(navigator, 'webdriver', { configurable: true, value: true })
    class UnavailableRecog {
      static available = async () => 'unavailable' as const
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
    try {
      await withSpeechCtor(UnavailableRecog, async () => {
        expect(await confirmOnDeviceSpeechAvailable('en-US')).toBe(false)
      })
    } finally {
      Object.defineProperty(navigator, 'webdriver', { configurable: true, value: prev })
    }
  })
})
