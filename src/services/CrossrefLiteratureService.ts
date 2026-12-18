import { z } from 'zod'

const CROSSREF_ORIGIN = 'https://api.crossref.org'
const MAX_QUERY_LENGTH = 200
const MAX_DOI_LENGTH = 300
const MAX_LIMIT = 20
const DEFAULT_TIMEOUT_MS = 5_000
const DEFAULT_MAX_CONCURRENT = 2
const DEFAULT_MIN_INTERVAL_MS = 100

const CrossrefAuthorSchema = z.object({
  given: z.string().optional(),
  family: z.string().optional(),
  name: z.string().optional(),
}).passthrough()

const CrossrefWorkSchema = z.object({
  DOI: z.string().optional(),
  title: z.array(z.string()).optional(),
  author: z.array(CrossrefAuthorSchema).optional(),
  type: z.string().optional(),
  publisher: z.string().optional(),
  URL: z.string().optional(),
  'container-title': z.array(z.string()).optional(),
  issued: z.object({ 'date-parts': z.array(z.array(z.number())).optional() }).optional(),
  'published-print': z.object({ 'date-parts': z.array(z.array(z.number())).optional() }).optional(),
  'published-online': z.object({ 'date-parts': z.array(z.array(z.number())).optional() }).optional(),
  update: z.array(z.object({ label: z.string().optional(), type: z.string().optional() }).passthrough()).optional(),
}).passthrough()

const CrossrefSearchResponseSchema = z.object({
  message: z.object({
    items: z.array(z.unknown()),
    'total-results': z.number().int().nonnegative().optional(),
    'next-cursor': z.string().optional(),
  }).passthrough(),
}).passthrough()

const CrossrefWorkResponseSchema = z.object({ message: z.unknown() }).passthrough()

export type LiteratureVerificationLevel = 'verified_identity' | 'suggested_relevance' | 'evidence_not_assessed'

export interface BibliographicAuthor {
  fullName: string | null
  given: string | null
  family: string | null
}

export interface BibliographicReference {
  doi: string | null
  title: string | null
  authors: BibliographicAuthor[]
  publishedYear: number | null
  containerTitle: string | null
  publicationType: string | null
  publisher: string | null
  url: string | null
  source: 'crossref'
  retrievedAt: string
  verification: {
    identity: LiteratureVerificationLevel
    relevance: LiteratureVerificationLevel
    evidence: LiteratureVerificationLevel
  }
  incompleteFields: string[]
  editorialUpdates: string[]
}

export interface BibliographicSearchResult {
  source: 'crossref'
  queriedAt: string
  totalResults: number
  nextCursor: string | null
  items: BibliographicReference[]
}

export class CrossrefLiteratureError extends Error {
  constructor(
    public readonly code: 'RATE_LIMITED' | 'NOT_FOUND' | 'TIMEOUT' | 'UNAVAILABLE' | 'INVALID_RESPONSE',
    message: string,
    public readonly statusCode = 502,
  ) {
    super(message)
    this.name = 'CrossrefLiteratureError'
  }
}

type FetchImplementation = typeof fetch

interface CrossrefLiteratureServiceOptions {
  fetchImpl?: FetchImplementation
  now?: () => Date
  timeoutMs?: number
  maxConcurrent?: number
  minIntervalMs?: number
}

function normalizeDoi(value: string): string | null {
  const normalized = value.trim()
    .replace(/^doi:\s*/i, '')
    .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '')
    .replace(/[.,;]+$/, '')
    .toLowerCase()
  return /^10\.\d{4,9}\/[\S]+$/.test(normalized) ? normalized : null
}

function safeExternalUrl(value: string | undefined): string | null {
  if (!value) return null
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null
  } catch {
    return null
  }
}

function publishedYear(work: z.infer<typeof CrossrefWorkSchema>): number | null {
  const dates = [work['published-print'], work['published-online'], work.issued]
  for (const date of dates) {
    const year = date?.['date-parts']?.[0]?.[0]
    if (typeof year === 'number' && Number.isInteger(year) && year >= 1000 && year <= 9999) return year
  }
  return null
}

function normalizeAuthor(author: z.infer<typeof CrossrefAuthorSchema>): BibliographicAuthor {
  const given = author.given?.trim() || null
  const family = author.family?.trim() || null
  const fullName = author.name?.trim() || [given, family].filter(Boolean).join(' ') || null
  return { fullName, given, family }
}

function normalizeWork(input: unknown, now: Date): BibliographicReference | null {
  const parsed = CrossrefWorkSchema.safeParse(input)
  if (!parsed.success) return null
  const work = parsed.data
  const doi = work.DOI ? normalizeDoi(work.DOI) : null
  const title = work.title?.[0]?.trim() || null
  const authors = (work.author ?? []).map(normalizeAuthor)
  const year = publishedYear(work)
  const containerTitle = work['container-title']?.[0]?.trim() || null
  const url = safeExternalUrl(work.URL)
  const incompleteFields = [
    !doi && 'doi',
    !title && 'title',
    authors.length === 0 && 'authors',
    year === null && 'publishedYear',
    !containerTitle && 'containerTitle',
  ].filter((field): field is string => Boolean(field))
  const editorialUpdates = (work.update ?? [])
    .map((update) => update.label?.trim() || update.type?.trim() || '')
    .filter(Boolean)

  return {
    doi,
    title,
    authors,
    publishedYear: year,
    containerTitle,
    publicationType: work.type?.trim() || null,
    publisher: work.publisher?.trim() || null,
    url,
    source: 'crossref',
    retrievedAt: now.toISOString(),
    verification: {
      identity: 'verified_identity',
      relevance: 'suggested_relevance',
      evidence: 'evidence_not_assessed',
    },
    incompleteFields,
    editorialUpdates,
  }
}

function deduplicate(items: BibliographicReference[]): BibliographicReference[] {
  const seen = new Set<string>()
  return items.filter((item) => {
    const key = item.doi ?? `${item.title?.toLowerCase() ?? ''}|${item.publishedYear ?? ''}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

class RequestGate {
  private active = 0
  private lastStartedAt = 0
  private readonly waiters: Array<() => void> = []

  constructor(private readonly maxConcurrent: number, private readonly minIntervalMs: number) {}

  async run<T>(operation: () => Promise<T>): Promise<T> {
    if (this.active >= this.maxConcurrent) await new Promise<void>((resolve) => this.waiters.push(resolve))
    const delay = Math.max(0, this.lastStartedAt + this.minIntervalMs - Date.now())
    if (delay > 0) await new Promise<void>((resolve) => setTimeout(resolve, delay))
    this.active += 1
    this.lastStartedAt = Date.now()
    try {
      return await operation()
    } finally {
      this.active -= 1
      this.waiters.shift()?.()
    }
  }
}

export class CrossrefLiteratureService {
  private readonly fetchImpl: FetchImplementation
  private readonly now: () => Date
  private readonly timeoutMs: number
  private readonly gate: RequestGate

  constructor(options: CrossrefLiteratureServiceOptions = {}) {
    this.fetchImpl = options.fetchImpl ?? fetch
    this.now = options.now ?? (() => new Date())
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
    this.gate = new RequestGate(options.maxConcurrent ?? DEFAULT_MAX_CONCURRENT, options.minIntervalMs ?? DEFAULT_MIN_INTERVAL_MS)
  }

  async search(query: string, limit = 10, cursor?: string): Promise<BibliographicSearchResult> {
    const normalizedQuery = query.trim()
    if (normalizedQuery.length < 2 || normalizedQuery.length > MAX_QUERY_LENGTH) {
      throw new CrossrefLiteratureError('INVALID_RESPONSE', 'A consulta bibliográfica deve ter entre 2 e 200 caracteres.', 400)
    }
    const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), MAX_LIMIT)
    const url = new URL('/works', CROSSREF_ORIGIN)
    url.searchParams.set('query.bibliographic', normalizedQuery)
    url.searchParams.set('rows', String(safeLimit))
    url.searchParams.set('cursor', cursor?.trim() || '*')
    const queriedAt = this.now()
    const payload = await this.request(url)
    const parsed = CrossrefSearchResponseSchema.safeParse(payload)
    if (!parsed.success) throw new CrossrefLiteratureError('INVALID_RESPONSE', 'A fonte bibliográfica retornou dados inválidos.')
    const items = deduplicate(parsed.data.message.items.map((item) => normalizeWork(item, queriedAt)).filter((item): item is BibliographicReference => item !== null))
    return {
      source: 'crossref',
      queriedAt: queriedAt.toISOString(),
      totalResults: parsed.data.message['total-results'] ?? items.length,
      nextCursor: parsed.data.message['next-cursor'] ?? null,
      items,
    }
  }

  async byDoi(input: string): Promise<BibliographicReference> {
    if (input.trim().length > MAX_DOI_LENGTH) throw new CrossrefLiteratureError('INVALID_RESPONSE', 'O DOI informado excede o limite permitido.', 400)
    const doi = normalizeDoi(input)
    if (!doi) throw new CrossrefLiteratureError('INVALID_RESPONSE', 'O DOI informado não possui formato válido.', 400)
    const url = new URL(`/works/${encodeURIComponent(doi)}`, CROSSREF_ORIGIN)
    const queriedAt = this.now()
    const payload = await this.request(url)
    const parsed = CrossrefWorkResponseSchema.safeParse(payload)
    if (!parsed.success) throw new CrossrefLiteratureError('INVALID_RESPONSE', 'A fonte bibliográfica retornou dados inválidos.')
    const reference = normalizeWork(parsed.data.message, queriedAt)
    if (!reference) throw new CrossrefLiteratureError('INVALID_RESPONSE', 'A fonte bibliográfica retornou um registro incompleto.')
    return reference
  }

  private async request(url: URL): Promise<unknown> {
    if (url.origin !== CROSSREF_ORIGIN || url.hostname !== 'api.crossref.org') {
      throw new CrossrefLiteratureError('UNAVAILABLE', 'Fonte bibliográfica não permitida.')
    }
    return this.gate.run(async () => {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), this.timeoutMs)
      try {
        const response = await this.fetchImpl(url.toString(), {
          method: 'GET',
          headers: { Accept: 'application/json', 'User-Agent': 'DARCY/2.0 bibliographic-read-only' },
          redirect: 'error',
          signal: controller.signal,
        })
        if (response.status === 429) throw new CrossrefLiteratureError('RATE_LIMITED', 'A fonte bibliográfica limitou temporariamente as consultas.', 429)
        if (response.status === 404) throw new CrossrefLiteratureError('NOT_FOUND', 'O registro bibliográfico não foi encontrado.', 404)
        if (!response.ok) throw new CrossrefLiteratureError('UNAVAILABLE', 'A fonte bibliográfica está indisponível.', 502)
        return await response.json() as unknown
      } catch (error) {
        if (error instanceof CrossrefLiteratureError) throw error
        if (error instanceof DOMException && error.name === 'AbortError') throw new CrossrefLiteratureError('TIMEOUT', 'A consulta bibliográfica excedeu o tempo limite.', 504)
        throw new CrossrefLiteratureError('UNAVAILABLE', 'Não foi possível consultar a fonte bibliográfica.', 502)
      } finally {
        clearTimeout(timeout)
      }
    })
  }
}

export const crossrefLiteratureService = new CrossrefLiteratureService()
