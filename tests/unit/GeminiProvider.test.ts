import { beforeEach, describe, expect, it, vi } from 'vitest'

const geminiState = vi.hoisted(() => ({ generateContent: vi.fn() }))

vi.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: class {
    constructor(_key: string) {}
    getGenerativeModel() { return { generateContent: geminiState.generateContent, startChat: () => ({ sendMessage: geminiState.generateContent }) } }
  },
  HarmBlockThreshold: { BLOCK_MEDIUM_AND_ABOVE: 'BLOCK_MEDIUM_AND_ABOVE' },
  HarmCategory: {
    HARM_CATEGORY_HARASSMENT: 'HARM_CATEGORY_HARASSMENT',
    HARM_CATEGORY_HATE_SPEECH: 'HARM_CATEGORY_HATE_SPEECH',
    HARM_CATEGORY_SEXUALLY_EXPLICIT: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
    HARM_CATEGORY_DANGEROUS_CONTENT: 'HARM_CATEGORY_DANGEROUS_CONTENT',
  },
}))

import { GeminiProvider } from '../../src/services/ai/providers/gemini.provider'

const request = {
  systemInstruction: 'Instrução sintética.',
  history: [],
  prompt: 'Caso sintético.',
  mode: 'single-turn' as const,
  options: { temperature: 0, topP: 1, topK: 1, maxOutputTokens: 128, maxRetries: 0 },
}

describe('GeminiProvider telemetria compatível com SDK instalado', () => {
  beforeEach(() => {
    process.env.GEMINI_API_KEY = 'synthetic'
    delete process.env.DARCY_ENV_FILE
    delete process.env.DARCY_E2E_GUARD
    geminiState.generateContent.mockReset()
  })

  it('normaliza usageMetadata sem inventar tokens de raciocínio', async () => {
    geminiState.generateContent.mockResolvedValue({ response: {
      text: () => '{"findings":[]}',
      usageMetadata: { promptTokenCount: 80, candidatesTokenCount: 12, totalTokenCount: 92, cachedContentTokenCount: 20 },
    } })
    const result = await new GeminiProvider().generateWithTelemetry(request)
    expect(result).toMatchObject({ outputText: '{"findings":[]}', modelUsed: null, requestId: null, cancellationSupported: false })
    expect(result.usage).toEqual({ source: 'provider', inputTokens: 80, outputTokens: 12, reasoningTokens: null, cachedInputTokens: 20, totalTokens: 92 })
  })

  it('mantém uso desconhecido quando SDK não retorna usageMetadata', async () => {
    geminiState.generateContent.mockResolvedValue({ response: { text: () => '{"findings":[]}' } })
    const result = await new GeminiProvider().generateWithTelemetry(request)
    expect(result.usage).toEqual({ source: 'unknown', inputTokens: null, outputTokens: null, reasoningTokens: null, cachedInputTokens: null, totalTokens: null })
  })
})
