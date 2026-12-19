import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createServer, request as httpRequest, type IncomingMessage, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'

const mocks = vi.hoisted(() => ({
  authGetUser: vi.fn(),
  ensureProfile: vi.fn(),
  findProjectByIdAndOwner: vi.fn(),
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  EvidenceError: class BibliographicEvidenceError extends Error {
    code = 'STALE_REVISION'
    statusCode = 409
  },
}))

vi.mock('../../src/lib/supabase', () => ({ getSupabaseClient: () => ({ auth: { getUser: mocks.authGetUser } }) }))
vi.mock('../../src/services/ProfileService', () => ({ ensureProfile: mocks.ensureProfile }))
vi.mock('../../src/services/ProjectService', () => ({ findProjectByIdAndOwner: mocks.findProjectByIdAndOwner }))
vi.mock('../../src/services/ResumoAcademicoBibliographicEvidenceService', () => ({
  listOwnedBibliographicEvidences: mocks.list,
  createOwnedBibliographicEvidence: mocks.create,
  updateOwnedBibliographicEvidence: mocks.update,
  removeOwnedBibliographicEvidence: mocks.remove,
  BibliographicEvidenceError: mocks.EvidenceError,
}))

import app from '../../src/app'

let server: Server
let port: number

function request(path: string, method: 'GET' | 'POST' | 'PATCH' | 'DELETE', body?: unknown): Promise<{ status: number; body: unknown }> {
  return new Promise((resolve, reject) => {
    const serialized = body === undefined ? undefined : JSON.stringify(body)
    const req = httpRequest({ hostname: '127.0.0.1', port, path, method, headers: { Authorization: 'Bearer token', ...(serialized ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(serialized) } : {}) } }, (response: IncomingMessage) => {
      const chunks: Buffer[] = []
      response.on('data', (chunk: Buffer) => chunks.push(chunk))
      response.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8')
        resolve({ status: response.statusCode ?? 0, body: text ? JSON.parse(text) as unknown : null })
      })
    })
    req.on('error', reject)
    req.end(serialized)
  })
}

const evidence = {
  id: 'evidence-1', projectId: 'project-1', profileId: 'profile-1', referenceId: 'reference-1', claimId: 'claim-1',
  referenceTitle: 'Estudo', referenceDoi: '10.1000/example', claim: 'Afirmação sintética.', publicationSection: 'Resultados', location: 'p. 2',
  paraphrase: 'Paráfrase', excerpt: null, interpretation: 'Interpretação', limitation: null, assessment: 'em_analise', textVersionId: null,
  progressRevision: 0, stale: false, operationId: 'op-1', createdAt: new Date('2026-12-19T12:00:00Z'), updatedAt: new Date('2026-12-19T12:00:00Z'),
}

describe('rotas autenticadas da matriz de evidências', () => {
  beforeAll(async () => {
    server = createServer(app)
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    port = (server.address() as AddressInfo).port
  })
  afterAll(async () => new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())))
  beforeEach(() => {
    for (const mock of Object.values(mocks)) if (typeof mock === 'function' && 'mockReset' in mock) (mock as unknown as { mockReset: () => void }).mockReset()
    mocks.authGetUser.mockResolvedValue({ data: { user: { id: 'profile-1' } }, error: null })
    mocks.ensureProfile.mockResolvedValue(undefined)
    mocks.findProjectByIdAndOwner.mockResolvedValue({ id: 'project-1', type: 'resumo-academico' })
  })

  it('lista, cria, edita e remove evidências somente autenticado', async () => {
    mocks.list.mockResolvedValue([evidence])
    expect((await request('/api/v1/modulos/resumo-academico/project-1/literature/evidences', 'GET')).status).toBe(200)
    mocks.create.mockResolvedValue(evidence)
    expect((await request('/api/v1/modulos/resumo-academico/project-1/literature/claims/claim-1/evidences', 'POST', {
      referenceId: 'reference-1', paraphrase: 'Paráfrase', interpretation: 'Interpretação', expectedRevision: 0, operationId: 'op-1',
    })).status).toBe(201)
    mocks.update.mockResolvedValue({ ...evidence, assessment: 'inconclusiva' })
    expect((await request('/api/v1/modulos/resumo-academico/project-1/literature/evidences/evidence-1', 'PATCH', { assessment: 'inconclusiva', expectedRevision: 0 })).status).toBe(200)
    mocks.remove.mockResolvedValue(true)
    expect((await request('/api/v1/modulos/resumo-academico/project-1/literature/evidences/evidence-1', 'DELETE', { expectedRevision: 0 })).status).toBe(204)
  })

  it('retorna 409 para revisão obsoleta e 401 sem sessão', async () => {
    mocks.create.mockRejectedValue(new mocks.EvidenceError('revisão obsoleta'))
    expect((await request('/api/v1/modulos/resumo-academico/project-1/literature/claims/claim-1/evidences', 'POST', { referenceId: 'reference-1', paraphrase: 'Paráfrase', interpretation: 'Interpretação', expectedRevision: 0, operationId: 'stale' })).status).toBe(409)
    mocks.authGetUser.mockResolvedValue({ data: { user: null }, error: null })
    expect((await request('/api/v1/modulos/resumo-academico/project-1/literature/evidences', 'GET')).status).toBe(401)
  })
})
