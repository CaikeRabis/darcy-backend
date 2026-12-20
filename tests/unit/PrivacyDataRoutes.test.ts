import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createServer, request as httpRequest, type IncomingMessage, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'

const mocks = vi.hoisted(() => ({
  authGetUser: vi.fn(),
  ensureProfile: vi.fn(),
  exportData: vi.fn(),
  getDeletion: vi.fn(),
  requestDeletion: vi.fn(),
}))

vi.mock('../../src/lib/supabase', () => ({ getSupabaseClient: () => ({ auth: { getUser: mocks.authGetUser } }) }))
vi.mock('../../src/services/ProfileService', () => ({ ensureProfile: mocks.ensureProfile }))
vi.mock('../../src/services/PrivacyDataService', () => ({
  exportOwnedProjectData: mocks.exportData,
  getOwnedProjectDeletionRequest: mocks.getDeletion,
  requestOwnedProjectDeletion: mocks.requestDeletion,
}))

import app from '../../src/app'

let server: Server
let port: number

function request(path: string, method: 'GET' | 'POST', body?: unknown, authorization = 'Bearer token'): Promise<{ status: number; body: unknown; headers: IncomingMessage['headers'] }> {
  return new Promise((resolve, reject) => {
    const serialized = body === undefined ? undefined : JSON.stringify(body)
    const req = httpRequest({ hostname: '127.0.0.1', port, path, method, headers: {
      Authorization: authorization,
      ...(serialized ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(serialized) } : {}),
    } }, (response: IncomingMessage) => {
      const chunks: Buffer[] = []
      response.on('data', (chunk: Buffer) => chunks.push(chunk))
      response.on('end', () => resolve({ status: response.statusCode ?? 0, body: JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown, headers: response.headers }))
    })
    req.on('error', reject)
    req.end(serialized)
  })
}

describe('rotas de privacidade do projeto', () => {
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
  })

  it('exporta apenas para usuário autenticado e encaminha ownership', async () => {
    mocks.exportData.mockResolvedValue({ schemaVersion: 'darcy-project-export-v1', project: { id: 'project-1' } })
    const result = await request('/api/projects/project-1/privacy/export', 'GET')
    expect(result.status).toBe(200)
    expect(result.body).toMatchObject({ ok: true, export: { schemaVersion: 'darcy-project-export-v1' } })
    expect(result.headers['cache-control']).toBe('private, no-store')
    expect(result.headers.pragma).toBe('no-cache')
    expect(mocks.exportData).toHaveBeenCalledWith('project-1', 'profile-1')
  })

  it('retorna 404 para projeto sem ownership', async () => {
    mocks.exportData.mockResolvedValue(undefined)
    const result = await request('/api/projects/project-a/privacy/export', 'GET')
    expect(result.status).toBe(404)
  })

  it('exige confirmação explícita para solicitar exclusão e mantém a operação não destrutiva', async () => {
    const invalid = await request('/api/projects/project-1/privacy/deletion-request', 'POST', {})
    expect(invalid.status).toBe(400)
    mocks.requestDeletion.mockResolvedValue({ id: 'deletion-1', projectId: 'project-1', status: 'pendente' })
    const accepted = await request('/api/projects/project-1/privacy/deletion-request', 'POST', { confirmation: true })
    expect(accepted.status).toBe(202)
    expect(mocks.requestDeletion).toHaveBeenCalledWith('project-1', 'profile-1', true)
  })

  it('não permite consultar solicitação de outro projeto sem registro próprio', async () => {
    mocks.getDeletion.mockResolvedValue(undefined)
    const result = await request('/api/projects/project-b/privacy/deletion-request', 'GET')
    expect(result.status).toBe(404)
  })
})
