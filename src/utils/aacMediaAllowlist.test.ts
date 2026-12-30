import { describe, expect, it } from 'vitest'
import {
  cssBackgroundImageUrl,
  isAllowedAudioMediaUrl,
  isAllowedImageMediaUrl,
  isAllowedMulberryFile,
} from './aacMediaAllowlist'

describe('AAC media allowlist', () => {
  it('accepts data-image / data-audio and shipped same-origin assets', () => {
    expect(isAllowedImageMediaUrl('data:image/png;base64,AAAA')).toBe(true)
    expect(isAllowedImageMediaUrl('/vsd/playground.svg')).toBe(true)
    expect(isAllowedAudioMediaUrl('data:audio/wav;base64,BBBB')).toBe(true)
    expect(isAllowedAudioMediaUrl('data:audio/webm;codecs=opus;base64,CCCC')).toBe(true)
    expect(isAllowedMulberryFile('want_,_to.svg')).toBe(true)
  })

  it('rejects off-origin URLs, javascript, CSS breakers, and path mulberry names', () => {
    expect(isAllowedImageMediaUrl('https://evil.example/x.png')).toBe(false)
    expect(isAllowedImageMediaUrl('javascript:alert(1)')).toBe(false)
    expect(isAllowedImageMediaUrl('data:image/png;base64,AA") ;url(https://evil')).toBe(false)
    expect(isAllowedImageMediaUrl('/vsd/../secret.svg')).toBe(false)
    expect(isAllowedMulberryFile('../etc/passwd.svg')).toBe(false)
    expect(isAllowedMulberryFile('folder/icon.svg')).toBe(false)
    expect(cssBackgroundImageUrl('https://evil.example/x.png')).toBeUndefined()
    expect(cssBackgroundImageUrl('data:image/jpeg;base64,AAAA')).toBe(
      'url("data:image/jpeg;base64,AAAA")',
    )
  })
})
