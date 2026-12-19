import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createServer, request as httpRequest, type IncomingMessage, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'

const mocks = vi.hoisted(() => ({
  authGetUser: vi.fn(),
  ensureProfile: vi.fn(),
  findProjectByIdAndOwner: vi.fn(),
  getContext: vi.fn(),
}))

vi.mock('../../src/lib/supabase', () => ({ getSupabaseClient: () => ({ auth: { getUser: mocks.authGetUser } }) }))
vi.mock('../../src/services/ProfileService', () => ({ ensureProfile: mocks.ensureProfile }))
vi.mock('../../src/services/ProjectService', () => ({ findProjectByIdAndOwner: mocks.findProjectByIdAndOwner }))
vi.mock('../../src/services/ResumoAcademicoBibliographicContextService', () => ({ getOwnedResumoAcademicoBibliographicContext: mocks.getContext }))

import app from '../../src/app'

let server: Server
let port: number

function request(path: string, authorization = 'Bearer token'): Promise<{ status: number; body: unknown }> {
  return new Promise((resolve, reject) => {
    const req = httpRequest({ hostname: '127.0.0.1', port, path, method: 'GET', headers: { Authorization: authorization } }, (response: IncomingMessage) => {
      const chunks: Buffer[] = []
      response.on('data', (chunk: Buffer) => chunks.push(chunk))
      response.on('end', () => resolve({ status: response.statusCode ?? 0, body: JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown }))
    })
    req.on('error', reject)
    req.end()
  })
}

describe('rota autenticada da memória bibliográfica', () => {
  beforeAll(async () => {
    server = createServer(app)
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    port = (server.address() as AddressInfo).port
  })
  afterAll(async () => new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())))
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset()
    mocks.authGetUser.mockResolvedValue({ data: { user: { id: 'profile-1' } }, error: null })
    mocks.ensureProfile.mockResolvedValue(undefined)
    mocks.findProjectByIdAndOwner.mockResolvedValue({ id: 'project-1', type: 'resumo-academico' })
  })

  it('retorna contexto somente após autenticação e ownership', async () => {
    mocks.getContext.mockResolvedValue({ projectId: 'project-1', revision: 3, references: [], claims: [], summary: { referenceCount: 0, claimCount: 0, pendingAssessmentCount: 0, unconfirmedSupportCount: 0, staleClaimCount: 0, unlinkedReferenceCount: 0 }, limitations: ['sem prova independente'] })
    const result = await request('/api/v1/modulos/resumo-academico/project-1/literature/context')
    expect(result.status).toBe(200)
    expect(mocks.getContext).toHaveBeenCalledWith('project-1', 'profile-1')
  })

  it('não expõe contexto a sessão ausente', async () => {
    const result = await request('/api/v1/modulos/resumo-academico/project-1/literature/context', '')
    expect(result.status).toBe(401)
    expect(mocks.getContext).not.toHaveBeenCalled()
  })
})
