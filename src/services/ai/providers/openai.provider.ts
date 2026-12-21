/**
 * Projeto: DARCY — Sistema Inteligente de Orientação Científica
 *
 * Autor: Caike Carvalho Rabis
 *
 * Titular dos direitos patrimoniais: Escrita com Ciência
 *
 * Copyright (c) 2026 Escrita com Ciência.
 *
 * Todos os direitos reservados.
 *
 * Consulte NOTICE.txt para informações de titularidade.
 */


import OpenAI, {
  APIConnectionError,
  APIConnectionTimeoutError,
  AuthenticationError,
  BadRequestError,
  PermissionDeniedError,
  RateLimitError,
} from 'openai'
import type { ResponseInput } from 'openai/resources/responses/responses'
import type { ResponseCreateParamsNonStreaming } from 'openai/resources/responses/responses'

import {
  AIProviderError,
  type AIGenerationRequest,
  type AITelemetryResult,
} from '../contracts'
import { DARCY_RESPONSE_JSON_SCHEMA } from '../darcyResponseValidation'
import type { AIProvider } from '../provider'
import { getE2EEnvironmentIdentity } from '../../../config/e2eEnvironment'

export class OpenAIProvider implements AIProvider {
  public readonly name = 'openai' as const
  public readonly model = process.env.OPENAI_MODEL?.trim() || 'gpt-5.6-luna'
  private readonly client: OpenAI

  constructor() {
    if (getE2EEnvironmentIdentity()) {
      throw new AIProviderError('PROVIDER_ERROR', this.name)
    }
    const apiKey = process.env.OPENAI_API_KEY?.trim()

    if (!apiKey) {
      throw new AIProviderError('AUTH_ERROR', this.name)
    }

    this.client = new OpenAI({ apiKey })
  }

  async generate(request: AIGenerationRequest): Promise<string> {
    const result = await this.generateWithUsage(request)
    return result.outputText
  }

  /** Metadados internos para o runner experimental; não altera o contrato AIProvider. */
  async generateWithUsage(request: AIGenerationRequest): Promise<{
    outputText: string
    inputTokens: number | null
    outputTokens: number | null
  }> {
    try {
      const result = await this.generateWithTelemetry(request)
      if (!result.outputText) {
        throw new AIProviderError(result.completion === 'refused' ? 'CONTENT_BLOCKED' : 'PROVIDER_ERROR', this.name)
      }
      return {
        outputText: result.outputText,
        inputTokens: result.usage.inputTokens,
        outputTokens: result.usage.outputTokens,
      }
    } catch (error) {
      throw this.normalizeError(error)
    }
  }

  async generateWithTelemetry(request: AIGenerationRequest): Promise<AITelemetryResult> {
    try {
      const response = await this.createResponse(request)
      const refused = response.output.some(
        (item) => item.type === 'message' && item.content.some((content) => content.type === 'refusal'),
      )
      const usage = response.usage
      return {
        outputText: response.output_text || null,
        completion: refused ? 'refused' : response.status === 'completed' ? 'completed' : 'incomplete',
        modelUsed: response.model ? String(response.model) : null,
        requestId: response._request_id ?? null,
        cancellationSupported: true,
        usage: {
          source: usage ? 'provider' : 'unknown',
          inputTokens: usage?.input_tokens ?? null,
          outputTokens: usage?.output_tokens ?? null,
          reasoningTokens: usage?.output_tokens_details?.reasoning_tokens ?? null,
          cachedInputTokens: usage?.input_tokens_details?.cached_tokens ?? null,
          totalTokens: usage?.total_tokens ?? null,
        },
      }
    } catch (error) {
      throw this.normalizeError(error)
    }
  }

  /** Resultado bruto exclusivo do runner experimental, inclusive recusas e respostas incompletas. */
  async generateForExperiment(request: AIGenerationRequest): Promise<{
    outputText: string | null
    inputTokens: number | null
    outputTokens: number | null
    completion: 'completed' | 'incomplete' | 'refused'
  }> {
    try {
      const response = await this.generateWithTelemetry(request)
      return {
        outputText: response.outputText,
        inputTokens: response.usage.inputTokens,
        outputTokens: response.usage.outputTokens,
        completion: response.completion,
      }
    } catch (error) {
      throw this.normalizeError(error)
    }
  }

  private async createResponse(request: AIGenerationRequest) {
    const input: ResponseInput = [
      ...request.history.map((message) => ({
        role: message.role,
        content: message.content,
      })),
      { role: 'user', content: request.prompt },
    ]

    const responseFormat = request.responseFormat ?? {
      name: 'darcy_response',
      description: 'Resposta estruturada do orientador acadêmico DARCY.',
      strict: false,
      schema: DARCY_RESPONSE_JSON_SCHEMA,
    }

    const body: ResponseCreateParamsNonStreaming = {
      model: this.model,
      instructions: request.systemInstruction,
      input,
      store: false,
      reasoning: { effort: 'none' as const },
      max_output_tokens: request.options.maxOutputTokens,
      temperature: request.options.temperature,
      text: {
        format: {
          type: 'json_schema',
          ...responseFormat,
        } as NonNullable<ResponseCreateParamsNonStreaming['text']>['format'],
      },
    }
    const requestOptions = request.signal || request.options.maxRetries !== undefined
      ? { signal: request.signal, maxRetries: request.options.maxRetries ?? 2 }
      : undefined
    return requestOptions ? this.client.responses.create(body, requestOptions) : this.client.responses.create(body)
  }

  private normalizeError(error: unknown): AIProviderError {
    if (error instanceof AIProviderError) return error
    if (error instanceof RateLimitError) return new AIProviderError('RATE_LIMIT', this.name)
    if (error instanceof AuthenticationError || error instanceof PermissionDeniedError) {
      return new AIProviderError('AUTH_ERROR', this.name)
    }
    if (error instanceof APIConnectionTimeoutError) return new AIProviderError('TIMEOUT', this.name)
    if (error instanceof APIConnectionError) return new AIProviderError('NETWORK_ERROR', this.name)
    if (error instanceof BadRequestError) {
      const message = error.message.toLowerCase()
      if (message.includes('content') || message.includes('safety') || message.includes('blocked')) {
        return new AIProviderError('CONTENT_BLOCKED', this.name)
      }
    }

    return new AIProviderError('PROVIDER_ERROR', this.name)
  }
}
