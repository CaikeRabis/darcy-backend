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
  ClaimError: class BibliographicClaimError extends Error {
    code = 'STALE_REVISION'
    statusCode = 409
  },
}))

vi.mock('../../src/lib/supabase', () => ({ getSupabaseClient: () => ({ auth: { getUser: mocks.authGetUser } }) }))
vi.mock('../../src/services/ProfileService', () => ({ ensureProfile: mocks.ensureProfile }))
vi.mock('../../src/services/ProjectService', () => ({ findProjectByIdAndOwner: mocks.findProjectByIdAndOwner }))
vi.mock('../../src/services/ResumoAcademicoBibliographicClaimService', () => ({
  listOwnedBibliographicClaims: mocks.list,
  createOwnedBibliographicClaim: mocks.create,
  updateOwnedBibliographicClaim: mocks.update,
  removeOwnedBibliographicClaim: mocks.remove,
  BibliographicClaimError: mocks.ClaimError,
}))

import app from '../../src/app'

let server: Server
let port: number

function request(path: string, method: 'GET' | 'POST' | 'PATCH' | 'DELETE', body?: unknown): Promise<{ status: number; body: unknown }> {
  return new Promise((resolve, reject) => {
    const serialized = body === undefined ? undefined : JSON.stringify(body)
    const req = httpRequest({ hostname: '127.0.0.1', port, path, method, headers: {
      Authorization: 'Bearer token',
      ...(serialized ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(serialized) } : {}),
    } }, (response: IncomingMessage) => {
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

const claim = {
  id: 'claim-1', projectId: 'project-1', profileId: 'profile-1', referenceId: 'reference-1', referenceTitle: 'Estudo', referenceDoi: '10.1000/example',
  claim: 'Afirmação sintética.', note: null, assessmentState: 'pertinencia_em_avaliacao', section: null, textVersionId: null, progressRevision: 2, operationId: 'op-1',
  createdAt: new Date('2026-12-18T12:00:00Z'), updatedAt: new Date('2026-12-18T12:00:00Z'),
}

describe('rotas autenticadas de fundamentação bibliográfica', () => {
  beforeAll(async () => {
    server = createServer(app)
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    port = (server.address() as AddressInfo).port
  })
  afterAll(async () => new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())))
  beforeEach(() => {
    for (const mock of Object.values(mocks)) {
      if (typeof mock === 'function' && 'mockReset' in mock) (mock as unknown as { mockReset: () => void }).mockReset()
    }
    mocks.authGetUser.mockResolvedValue({ data: { user: { id: 'profile-1' } }, error: null })
    mocks.ensureProfile.mockResolvedValue(undefined)
    mocks.findProjectByIdAndOwner.mockResolvedValue({ id: 'project-1', type: 'resumo-academico' })
  })

  it('lista e cria apenas após autenticação e vínculo explícito', async () => {
    mocks.list.mockResolvedValue([claim])
    expect((await request('/api/v1/modulos/resumo-academico/project-1/literature/claims', 'GET')).status).toBe(200)
    mocks.create.mockResolvedValue(claim)
    const result = await request('/api/v1/modulos/resumo-academico/project-1/literature/claims', 'POST', {
      referenceId: 'reference-1', claim: claim.claim, expectedRevision: 2, operationId: 'op-1',
    })
    expect(result.status).toBe(201)
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({ projectId: 'project-1', profileId: 'profile-1', referenceId: 'reference-1', expectedRevision: 2 }))
  })

  it('edita e remove a relação sem aceitar corpo incompleto', async () => {
    mocks.update.mockResolvedValue({ ...claim, note: 'Conferir' })
    expect((await request('/api/v1/modulos/resumo-academico/project-1/literature/claims/claim-1', 'PATCH', { note: 'Conferir' })).status).toBe(200)
    mocks.remove.mockResolvedValue(true)
    expect((await request('/api/v1/modulos/resumo-academico/project-1/literature/claims/claim-1', 'DELETE')).status).toBe(204)
    expect((await request('/api/v1/modulos/resumo-academico/project-1/literature/claims', 'POST', { referenceId: 'reference-1' })).status).toBe(400)
  })

  it('mapeia revisão obsoleta para conflito sem expor dados', async () => {
    mocks.create.mockRejectedValue(new mocks.ClaimError('revisão obsoleta'))
    const result = await request('/api/v1/modulos/resumo-academico/project-1/literature/claims', 'POST', { referenceId: 'reference-1', claim: claim.claim, expectedRevision: 1, operationId: 'op-stale' })
    expect(result.status).toBe(409)
  })
})
