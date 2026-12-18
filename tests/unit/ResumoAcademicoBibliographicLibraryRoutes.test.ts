import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createServer, request as httpRequest, type IncomingMessage, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'

const mocks = vi.hoisted(() => ({
  authGetUser: vi.fn(),
  ensureProfile: vi.fn(),
  findProjectByIdAndOwner: vi.fn(),
  list: vi.fn(),
  add: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}))

vi.mock('../../src/lib/supabase', () => ({ getSupabaseClient: () => ({ auth: { getUser: mocks.authGetUser } }) }))
vi.mock('../../src/services/ProfileService', () => ({ ensureProfile: mocks.ensureProfile }))
vi.mock('../../src/services/ProjectService', () => ({ findProjectByIdAndOwner: mocks.findProjectByIdAndOwner }))
vi.mock('../../src/services/ResumoAcademicoBibliographicLibraryService', () => ({
  listOwnedBibliographicReferences: mocks.list,
  addOwnedBibliographicReference: mocks.add,
  updateOwnedBibliographicReferenceNote: mocks.update,
  removeOwnedBibliographicReference: mocks.remove,
  BibliographicLibraryError: class BibliographicLibraryError extends Error { code = 'INVALID_NOTE'; statusCode = 400 },
}))

import app from '../../src/app'

let server: Server
let port: number

function request(path: string, method: 'GET' | 'POST' | 'PATCH' | 'DELETE', body?: unknown, authorization = 'Bearer token'): Promise<{ status: number; body: unknown }> {
  return new Promise((resolve, reject) => {
    const serialized = body === undefined ? undefined : JSON.stringify(body)
    const req = httpRequest({ hostname: '127.0.0.1', port, path, method, headers: {
      Authorization: authorization,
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

const reference = {
  id: 'reference-1', projectId: 'project-1', profileId: 'profile-1', sourceKey: 'doi:10.1000/example',
  doi: '10.1000/example', title: 'Título sintético', authors: [], publishedYear: 2024, containerTitle: null,
  publicationType: null, publisher: null, url: 'https://doi.org/10.1000/example', source: 'crossref',
  verification: { identity: 'verified_identity', relevance: 'suggested_relevance', evidence: 'evidence_not_assessed' }, incompleteFields: [], editorialUpdates: [],
  retrievedAt: new Date('2026-12-18T12:00:00.000Z'), note: 'Nota', createdAt: new Date('2026-12-18T12:00:00.000Z'), updatedAt: new Date('2026-12-18T12:00:00.000Z'),
}

describe('rotas autenticadas da biblioteca bibliográfica', () => {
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

  it('lista referências do projeto sem autenticação implícita', async () => {
    mocks.list.mockResolvedValue({ references: [reference], nextCursor: null })
    const result = await request('/api/v1/modulos/resumo-academico/project-1/literature?limit=10', 'GET')
    expect(result.status).toBe(200)
    expect(result.body).toMatchObject({ ok: true, library: { nextCursor: null } })
    expect(mocks.list).toHaveBeenCalledWith('project-1', 'profile-1', 10, undefined)
  })

  it('adiciona por DOI, preserva nota e não aceita corpo sem DOI', async () => {
    mocks.add.mockResolvedValue(reference)
    const result = await request('/api/v1/modulos/resumo-academico/project-1/literature', 'POST', { doi: '10.1000/example', note: 'Nota' })
    expect(result.status).toBe(201)
    expect(mocks.add).toHaveBeenCalledWith('project-1', 'profile-1', '10.1000/example', 'Nota')
    const invalid = await request('/api/v1/modulos/resumo-academico/project-1/literature', 'POST', {})
    expect(invalid.status).toBe(400)
  })

  it('edita e remove somente o vínculo pertencente ao projeto', async () => {
    mocks.update.mockResolvedValue({ ...reference, note: 'Atualizada' })
    expect((await request('/api/v1/modulos/resumo-academico/project-1/literature/reference-1', 'PATCH', { note: 'Atualizada' })).status).toBe(200)
    mocks.remove.mockResolvedValue(true)
    expect((await request('/api/v1/modulos/resumo-academico/project-1/literature/reference-1', 'DELETE')).status).toBe(204)
    mocks.update.mockResolvedValue(undefined)
    expect((await request('/api/v1/modulos/resumo-academico/project-other/literature/reference-1', 'PATCH', { note: 'vazamento' })).status).toBe(404)
  })
})
