import { describe, expect, it, vi } from 'vitest'
import {
  CrossrefLiteratureError,
  CrossrefLiteratureService,
} from '../../src/services/CrossrefLiteratureService'

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

const work = (overrides: Record<string, unknown> = {}) => ({
  DOI: '10.1234/Example.1',
  title: ['A verifiable study'],
  author: [{ given: 'Ana', family: 'Silva' }],
  type: 'journal-article',
  publisher: 'Example Press',
  URL: 'https://doi.org/10.1234/Example.1',
  'container-title': ['Journal of Examples'],
  issued: { 'date-parts': [[2024, 2, 1]] },
  ...overrides,
})
describe('CrossrefLiteratureService', () => {
  it('consulta por termos explícitos e normaliza metadados verificáveis', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(response({ message: { items: [work()], 'total-results': 1, 'next-cursor': 'next' } }))
    const service = new CrossrefLiteratureService({ fetchImpl, now: () => new Date('2026-12-18T12:00:00.000Z'), minIntervalMs: 0 })

    const result = await service.search('educação científica', 5)

    expect(result.items[0]).toMatchObject({
      doi: '10.1234/example.1', title: 'A verifiable study', publishedYear: 2024,
      source: 'crossref', verification: { identity: 'verified_identity', relevance: 'suggested_relevance', evidence: 'evidence_not_assessed' },
    })
    expect(result.items[0].authors[0].fullName).toBe('Ana Silva')
    expect(result.nextCursor).toBe('next')
    const url = String(fetchImpl.mock.calls[0][0])
    expect(url).toContain('query.bibliographic=educa%C3%A7%C3%A3o+cient%C3%ADfica')
    expect(url).toContain('rows=5')
    expect(url).toContain('cursor=*')
  })

  it('consulta DOI com normalização e não fabrica URL quando ausente', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(response({ message: work({ DOI: '10.5555/abc', URL: undefined }) }))
    const service = new CrossrefLiteratureService({ fetchImpl, minIntervalMs: 0 })

    const result = await service.byDoi('https://doi.org/10.5555/ABC')

    expect(result.doi).toBe('10.5555/abc')
    expect(result.url).toBeNull()
    expect(String(fetchImpl.mock.calls[0][0])).toContain('/works/10.5555%2Fabc')
  })

  it('marca metadados incompletos e deduplica registros', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(response({ message: { items: [work({ author: undefined }), work({})], 'total-results': 2 } }))
    const service = new CrossrefLiteratureService({ fetchImpl, minIntervalMs: 0 })

    const result = await service.search('tema sintético')

    expect(result.items).toHaveLength(1)
    expect(result.items[0].incompleteFields).toContain('authors')
  })

  it('retorna vazio quando a fonte não encontra trabalhos', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(response({ message: { items: [], 'total-results': 0 } }))
    const result = await new CrossrefLiteratureService({ fetchImpl, minIntervalMs: 0 }).search('consulta sem resultados')
    expect(result.items).toEqual([])
    expect(result.totalResults).toBe(0)
  })

  it.each([
    ['', 'INVALID_RESPONSE'], ['x', 'INVALID_RESPONSE'], ['https://example.com/private', 'INVALID_RESPONSE'],
  ])('rejeita DOI inválido sem chamada externa: %s', async (doi, code) => {
    const fetchImpl = vi.fn()
    await expect(new CrossrefLiteratureService({ fetchImpl, minIntervalMs: 0 }).byDoi(doi)).rejects.toMatchObject({ code })
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('distingue 429 da indisponibilidade geral', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(response({}, 429))
    await expect(new CrossrefLiteratureService({ fetchImpl, minIntervalMs: 0 }).search('consulta')).rejects.toMatchObject({ code: 'RATE_LIMITED', statusCode: 429 })
    const unavailable = vi.fn().mockResolvedValue(response({}, 503))
    await expect(new CrossrefLiteratureService({ fetchImpl: unavailable, minIntervalMs: 0 }).search('consulta')).rejects.toMatchObject({ code: 'UNAVAILABLE', statusCode: 502 })
  })

  it('converte timeout e bloqueia redirecionamento automático', async () => {
    const timeout = vi.fn().mockRejectedValue(new DOMException('aborted', 'AbortError'))
    await expect(new CrossrefLiteratureService({ fetchImpl: timeout, timeoutMs: 1, minIntervalMs: 0 }).search('consulta')).rejects.toBeInstanceOf(CrossrefLiteratureError)
    expect(timeout.mock.calls[0][1]).toMatchObject({ method: 'GET', redirect: 'error' })
  })

  it('não envia contexto privado além da consulta explicitamente fornecida', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(response({ message: { items: [] } }))
    await new CrossrefLiteratureService({ fetchImpl, minIntervalMs: 0 }).search('termo confirmado pelo pesquisador')
    const [url] = fetchImpl.mock.calls[0]
    expect(String(url)).not.toContain('resumo_completo')
    expect(String(url)).toContain('termo+confirmado+pelo+pesquisador')
  })
})
