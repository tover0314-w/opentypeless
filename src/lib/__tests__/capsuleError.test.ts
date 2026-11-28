import { describe, expect, it } from 'vitest'
import { capsuleErrorKeyFromPayload } from '../capsuleError'

describe('capsuleErrorKeyFromPayload', () => {
  it('keeps an empty recognition result distinct from silence and service failure', () => {
    expect(capsuleErrorKeyFromPayload({ code: 'stt_empty_result' })).toBe('stt_empty_result')
    expect(capsuleErrorKeyFromPayload({ code: 'stt_no_speech_detected' })).toBe(
      'stt_no_speech_detected',
    )
    expect(capsuleErrorKeyFromPayload({ code: 'stt_failed' })).toBe('stt_failed')
    expect(capsuleErrorKeyFromPayload('stt_empty_result')).toBe('stt_empty_result')
    expect(capsuleErrorKeyFromPayload('stt_no_speech_detected')).toBe('stt_no_speech_detected')
  })
  it('keeps microphone interruption distinct from model or unknown failures', () => {
    expect(
      capsuleErrorKeyFromPayload({
        code: 'microphone_interrupted',
        details: 'private device details',
      }),
    ).toBe('microphone_interrupted')
  })
  it.each([
    'ask_web_search_unavailable',
    'ask_web_search_quote_changed',
    'ask_web_search_no_sources',
  ] as const)('maps reviewed web failure codes without using private details: %s', (code) => {
    expect(capsuleErrorKeyFromPayload(code)).toBe(code)
    expect(capsuleErrorKeyFromPayload({ code, details: 'synthetic-private-detail' })).toBe(code)
  })
  it.each([
    'LLM response was truncated',
    'Anthropic LLM response was truncated',
    'Cloud LLM answer was truncated',
  ])('distinguishes incomplete answers: %s', (message) => {
    expect(capsuleErrorKeyFromPayload(message)).toBe('llm_answer_incomplete')
  })
  it('classifies selection failures without claiming a clipboard copy', () => {
    expect(capsuleErrorKeyFromPayload({ code: 'selection_read_failed' })).toBe(
      'selection_read_failed',
    )
    expect(
      capsuleErrorKeyFromPayload('Selection could not be read safely. Ask was not started.'),
    ).toBe('selection_read_failed')
  })
  it('keeps Apple speech authorization distinct from microphone authorization', () => {
    expect(
      capsuleErrorKeyFromPayload({
        code: 'stt_failed',
        details: 'Speech Recognition permission is denied for OpenTypeless',
      }),
    ).toBe('speech_permission_required')
    expect(capsuleErrorKeyFromPayload('Speech Recognition is restricted on this Mac')).toBe(
      'speech_permission_restricted',
    )
    expect(
      capsuleErrorKeyFromPayload('Timed out waiting for Speech Recognition authorization'),
    ).toBe('speech_permission_required')
  })

  it('does not confuse unavailable input devices with unsupported speech languages', () => {
    expect(capsuleErrorKeyFromPayload('Audio capture failed: No input device available')).toBe(
      'microphone_unavailable',
    )
    expect(
      capsuleErrorKeyFromPayload('Apple Speech recognizer could not be created for this language'),
    ).toBe('speech_language_unavailable')
    expect(capsuleErrorKeyFromPayload({ code: 'speech_permission_required' })).toBe(
      'speech_permission_required',
    )
  })
  it('distinguishes a missing cloud session from an invalid API key', () => {
    expect(
      capsuleErrorKeyFromPayload(
        'Auth error: Cloud STT: session token is missing. Please sign in first.',
      ),
    ).toBe('authentication_required')
    expect(capsuleErrorKeyFromPayload('Auth error: invalid API key')).toBe('stt_invalid_key')
  })

  it('recognizes microphone permission and network failures', () => {
    expect(capsuleErrorKeyFromPayload('Audio capture failed: microphone permission denied')).toBe(
      'microphone_permission_required',
    )
    expect(capsuleErrorKeyFromPayload('STT connection failed: network is unreachable')).toBe(
      'no_network',
    )
    expect(capsuleErrorKeyFromPayload({ code: 'authentication_required' })).toBe(
      'authentication_required',
    )
  })
  it('keeps structured STT quota errors short', () => {
    expect(
      capsuleErrorKeyFromPayload({
        code: 'stt_quota_exceeded',
        details: 'limit hit',
        retry_count: 0,
      }),
    ).toBe('stt_quota_exceeded')
  })

  it('keeps structured LLM quota errors short', () => {
    expect(
      capsuleErrorKeyFromPayload({
        code: 'llm_quota_exceeded',
        details: 'limit hit',
        retry_count: 0,
      }),
    ).toBe('llm_quota_exceeded')
  })

  it('keeps structured Wayland clipboard copy-only warnings short', () => {
    expect(
      capsuleErrorKeyFromPayload({
        code: 'output_wayland_clipboard_copy_only',
        retry_count: 0,
      }),
    ).toBe('output_wayland_clipboard_copy_only')
  })

  it('maps missing STT setup strings to a setup label', () => {
    expect(
      capsuleErrorKeyFromPayload(
        'STT API key is not configured. Please set it in Settings -> Speech Recognition.',
      ),
    ).toBe('stt_not_configured')
  })

  it('maps custom Whisper setup strings to a setup label', () => {
    expect(capsuleErrorKeyFromPayload('Local / Custom Whisper is missing base URL or model')).toBe(
      'stt_not_configured',
    )
  })

  it('maps accessibility errors to the short permission label', () => {
    expect(capsuleErrorKeyFromPayload('ACCESSIBILITY_REQUIRED')).toBe('accessibility_required')
  })

  it('maps wrapped accessibility output failures to the permission label', () => {
    expect(capsuleErrorKeyFromPayload('Output failed: ACCESSIBILITY_REQUIRED')).toBe(
      'accessibility_required',
    )
  })

  it('keeps structured accessibility errors short', () => {
    expect(
      capsuleErrorKeyFromPayload({
        code: 'accessibility_required',
        retry_count: 0,
      }),
    ).toBe('accessibility_required')
  })

  it('maps output failures to a short output label', () => {
    expect(capsuleErrorKeyFromPayload('Output failed: permission denied')).toBe('output_failed')
  })

  it('falls back safely for unknown structured errors', () => {
    expect(
      capsuleErrorKeyFromPayload({
        code: 'new_backend_error',
        retry_count: 0,
      }),
    ).toBe('unknown')
  })
})
