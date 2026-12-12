import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createServer, request as httpRequest, type IncomingMessage, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'

const authGetUser = vi.hoisted(() => vi.fn())
const ensureProfile = vi.hoisted(() => vi.fn())
const createReview = vi.hoisted(() => vi.fn())
const listReviews = vi.hoisted(() => vi.fn())
const decideReview = vi.hoisted(() => vi.fn())

vi.mock('../../src/lib/supabase', () => ({ getSupabaseClient: () => ({ auth: { getUser: authGetUser } }) }))
vi.mock('../../src/services/ProfileService', () => ({ ensureProfile }))
vi.mock('../../src/services/ScientificReviewService', () => ({ createScientificReview: createReview, listOwnedScientificReviews: listReviews, decideScientificReview: decideReview }))

import app from '../../src/app'

let server: Server
let port: number

function call(path: string, method: string, body?: unknown): Promise<{ status: number; body: any }> {
  return new Promise((resolve, reject) => {
    const serialized = body === undefined ? undefined : JSON.stringify(body)
    const req = httpRequest({ hostname: '127.0.0.1', port, path, method, headers: {
      Authorization: 'Bearer token', ...(serialized ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(serialized) } : {}),
    } }, (res: IncomingMessage) => {
      const chunks: Buffer[] = []
      res.on('data', (chunk) => chunks.push(chunk))
      res.on('end', () => resolve({ status: res.statusCode ?? 0, body: JSON.parse(Buffer.concat(chunks).toString('utf8')) }))
    })
    req.on('error', reject)
    req.end(serialized)
  })
}

describe('rotas de revisão científica comentada', () => {
  beforeAll(async () => {
    server = createServer(app)
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    port = (server.address() as AddressInfo).port
  })
  afterAll(async () => new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())))
  beforeEach(() => {
    authGetUser.mockReset().mockResolvedValue({ data: { user: { id: 'profile-a' } }, error: null })
    ensureProfile.mockReset().mockResolvedValue(undefined)
    createReview.mockReset().mockResolvedValue({ id: 'review-1', projectId: 'project-1' })
    listReviews.mockReset().mockResolvedValue([])
    decideReview.mockReset().mockResolvedValue({ id: 'review-1', decision: 'aceito' })
  })

  it('cria, lista e decide uma observação autenticada', async () => {
    await expect(call('/api/v1/modulos/resumo-academico/project-1/scientific-diagnoses/diagnosis-1/reviews', 'POST', { findingIndex: 0, operationId: 'create-op' })).resolves.toMatchObject({ status: 201, body: { ok: true } })
    await expect(call('/api/v1/modulos/resumo-academico/project-1/scientific-reviews?diagnosisId=diagnosis-1', 'GET')).resolves.toMatchObject({ status: 200, body: { ok: true, reviews: [] } })
    await expect(call('/api/v1/modulos/resumo-academico/project-1/scientific-reviews/review-1/decision', 'POST', { decision: 'aceito', expectedRevision: 2, operationId: 'decision-op' })).resolves.toMatchObject({ status: 200, body: { ok: true } })
    expect(decideReview).toHaveBeenCalledWith('project-1', 'profile-a', 'review-1', 'aceito', 2, 'decision-op', undefined)
  })

  it('rejeita payload incompleto antes do serviço', async () => {
    const result = await call('/api/v1/modulos/resumo-academico/project-1/scientific-diagnoses/diagnosis-1/reviews', 'POST', { findingIndex: -1 })
    expect(result.status).toBe(400)
    expect(createReview).not.toHaveBeenCalled()
  })
})
