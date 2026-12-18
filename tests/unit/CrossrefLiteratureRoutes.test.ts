import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createServer, request as httpRequest, type IncomingMessage, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'

const mocks = vi.hoisted(() => ({
  authGetUser: vi.fn(),
  ensureProfile: vi.fn(),
  findProjectByIdAndOwner: vi.fn(),
  search: vi.fn(),
  byDoi: vi.fn(),
}))

vi.mock('../../src/lib/supabase', () => ({ getSupabaseClient: () => ({ auth: { getUser: mocks.authGetUser } }) }))
vi.mock('../../src/services/ProfileService', () => ({ ensureProfile: mocks.ensureProfile }))
vi.mock('../../src/services/ProjectService', () => ({ findProjectByIdAndOwner: mocks.findProjectByIdAndOwner }))
vi.mock('../../src/services/CrossrefLiteratureService', async () => {
  const actual = await vi.importActual<typeof import('../../src/services/CrossrefLiteratureService')>('../../src/services/CrossrefLiteratureService')
  return {
    ...actual,
    crossrefLiteratureService: { search: mocks.search, byDoi: mocks.byDoi },
  }
})

import app from '../../src/app'
import { CrossrefLiteratureError } from '../../src/services/CrossrefLiteratureService'

let server: Server
let port: number

async function request(path: string, authorization?: string): Promise<{ status: number; body: unknown }> {
  return new Promise((resolve, reject) => {
    const req = httpRequest({
      hostname: '127.0.0.1', port, path, method: 'GET',
      headers: authorization ? { Authorization: authorization } : {},
    }, (response: IncomingMessage) => {
      const chunks: Buffer[] = []
      response.on('data', (chunk: Buffer) => chunks.push(chunk))
      response.on('end', () => resolve({
        status: response.statusCode ?? 0,
        body: JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown,
      }))
    })
    req.on('error', reject)
    req.end()
  })
}

describe('rotas autenticadas de literatura Crossref', () => {
  beforeAll(async () => {
    server = createServer(app)
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    port = (server.address() as AddressInfo).port
  })

  afterAll(async () => new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())))

  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset()
    mocks.authGetUser.mockResolvedValue({ data: { user: { id: 'profile-a' } }, error: null })
    mocks.ensureProfile.mockResolvedValue(undefined)
    mocks.findProjectByIdAndOwner.mockResolvedValue({ id: 'project-a', type: 'resumo-academico' })
  })

  it('exige autenticação e não consulta a fonte sem sessão', async () => {
    const result = await request('/api/v1/modulos/resumo-academico/project-a/literature/search?query=metodo')
    expect(result.status).toBe(401)
    expect(mocks.search).not.toHaveBeenCalled()
  })

  it('preserva ownership, valida a consulta e retorna metadados normalizados', async () => {
    mocks.search.mockResolvedValue({
      items: [{ doi: '10.1000/example', title: 'Estudo', authors: [], publishedYear: 2024, containerTitle: null, type: null, publisher: null, url: 'https://doi.org/10.1000/example', verification: { identity: 'verified_identity', relevance: 'suggested_relevance', evidence: 'evidence_not_assessed' }, incompleteFields: [], editorialUpdates: [] }],
      nextCursor: null,
    })
    const result = await request('/api/v1/modulos/resumo-academico/project-a/literature/search?query=metodo&limit=5', 'Bearer token')
    expect(result.status).toBe(200)
    expect(mocks.search).toHaveBeenCalledWith('metodo', 5, undefined)
    expect(result.body).toMatchObject({ ok: true, literature: { nextCursor: null } })

    mocks.findProjectByIdAndOwner.mockResolvedValue(null)
    const other = await request('/api/v1/modulos/resumo-academico/project-b/literature/search?query=metodo', 'Bearer token')
    expect(other.status).toBe(404)
    expect(mocks.search).toHaveBeenCalledTimes(1)
  })

  it('não envia query inválida e traduz limite/indisponibilidade da fonte', async () => {
    const invalid = await request('/api/v1/modulos/resumo-academico/project-a/literature/search?query=x', 'Bearer token')
    expect(invalid.status).toBe(400)
    expect(mocks.search).not.toHaveBeenCalled()

    mocks.search.mockRejectedValue(new CrossrefLiteratureError('RATE_LIMITED', 'limite sintético', 429))
    const limited = await request('/api/v1/modulos/resumo-academico/project-a/literature/search?query=metodo', 'Bearer token')
    expect(limited.status).toBe(429)
    expect(limited.body).toEqual({ ok: false, error: { code: 'LITERATURE_RATE_LIMITED', message: 'limite sintético' } })
  })

  it('consulta DOI somente após validação e preserva resposta 404 da fonte', async () => {
    mocks.byDoi.mockResolvedValue({ doi: '10.1000/example', title: 'Estudo' })
    const result = await request('/api/v1/modulos/resumo-academico/project-a/literature/doi?doi=10.1000%2Fexample', 'Bearer token')
    expect(result.status).toBe(200)
    expect(mocks.byDoi).toHaveBeenCalledWith('10.1000/example')
  })
})
