import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CrossrefLiteratureError } from '../../src/services/CrossrefLiteratureService'

const mocks = vi.hoisted(() => ({
  projectFindFirst: vi.fn(),
  referenceFindMany: vi.fn(),
  referenceFindUnique: vi.fn(),
  referenceCreate: vi.fn(),
  referenceUpdateMany: vi.fn(),
  referenceFindFirst: vi.fn(),
  referenceDeleteMany: vi.fn(),
  claimCount: vi.fn(),
  transaction: vi.fn(),
  byDoi: vi.fn(),
}))

vi.mock('../../src/lib/prisma', () => ({
  prisma: {
    project: { findFirst: mocks.projectFindFirst },
    resumoAcademicoBibliographicReference: {
      findMany: mocks.referenceFindMany,
      findUnique: mocks.referenceFindUnique,
      create: mocks.referenceCreate,
      updateMany: mocks.referenceUpdateMany,
      findFirst: mocks.referenceFindFirst,
      deleteMany: mocks.referenceDeleteMany,
    },
    resumoAcademicoBibliographicClaim: { count: mocks.claimCount },
    $transaction: mocks.transaction,
  },
}))

vi.mock('../../src/services/CrossrefLiteratureService', async () => {
  const actual = await vi.importActual<typeof import('../../src/services/CrossrefLiteratureService')>('../../src/services/CrossrefLiteratureService')
  return { ...actual, crossrefLiteratureService: { byDoi: mocks.byDoi } }
})

import {
  addOwnedBibliographicReference,
  listOwnedBibliographicReferences,
  removeOwnedBibliographicReference,
  updateOwnedBibliographicReferenceNote,
} from '../../src/services/ResumoAcademicoBibliographicLibraryService'

const reference = {
  id: 'reference-1', projectId: 'project-1', profileId: 'profile-1', sourceKey: 'doi:10.1000/example',
  doi: '10.1000/example', title: 'Título sintético', authors: [{ fullName: 'Ana Silva', given: 'Ana', family: 'Silva' }],
  publishedYear: 2024, containerTitle: 'Journal', publicationType: 'journal-article', publisher: 'Press',
  url: 'https://doi.org/10.1000/example', source: 'crossref', verification: { identity: 'verified_identity', relevance: 'suggested_relevance', evidence: 'evidence_not_assessed' }, incompleteFields: [], editorialUpdates: [],
  retrievedAt: new Date('2026-12-18T12:00:00.000Z'), note: 'Relação possível.',
  createdAt: new Date('2026-12-18T12:00:00.000Z'), updatedAt: new Date('2026-12-18T12:00:00.000Z'),
}

const crossref = {
  doi: '10.1000/example', title: 'Título sintético', authors: reference.authors,
  publishedYear: 2024, containerTitle: 'Journal', publicationType: 'journal-article', publisher: 'Press',
  url: 'https://doi.org/10.1000/example', source: 'crossref', retrievedAt: '2026-12-18T12:00:00.000Z',
  verification: { identity: 'verified_identity', relevance: 'suggested_relevance', evidence: 'evidence_not_assessed' },
  incompleteFields: [], editorialUpdates: [],
}

describe('biblioteca bibliográfica do Resumo Acadêmico', () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset()
    mocks.projectFindFirst.mockResolvedValue({ id: 'project-1' })
    mocks.claimCount.mockResolvedValue(0)
    mocks.transaction.mockImplementation(async (operation: (tx: unknown) => Promise<unknown>) => operation({
      project: { findFirst: vi.fn().mockResolvedValue({ id: 'project-1' }) },
      resumoAcademicoBibliographicReference: {
        findUnique: mocks.referenceFindUnique,
        create: mocks.referenceCreate,
      },
    }))
  })

  it('lista somente referências do projeto autenticado e pagina sem conteúdo externo adicional', async () => {
    mocks.referenceFindMany.mockResolvedValue([reference])
    const page = await listOwnedBibliographicReferences('project-1', 'profile-1', 10)
    expect(page).toEqual({ references: [reference], nextCursor: null })
    expect(mocks.referenceFindMany).toHaveBeenCalledWith(expect.objectContaining({ where: { projectId: 'project-1' }, take: 11 }))
  })

  it('reconsulta o DOI no Crossref e persiste apenas metadados retornados pela fonte', async () => {
    mocks.byDoi.mockResolvedValue(crossref)
    mocks.referenceFindUnique.mockResolvedValue(null)
    mocks.referenceCreate.mockResolvedValue(reference)
    const result = await addOwnedBibliographicReference('project-1', 'profile-1', ' DOI:10.1000/EXAMPLE ', 'Relação possível.')
    expect(result).toEqual(reference)
    expect(mocks.byDoi).toHaveBeenCalledWith('DOI:10.1000/EXAMPLE')
    expect(mocks.referenceCreate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ doi: '10.1000/example', note: 'Relação possível.', source: 'crossref' }) }))
  })

  it('é idempotente para DOI duplicado no mesmo projeto e não cria outra linha', async () => {
    mocks.byDoi.mockResolvedValue(crossref)
    mocks.referenceFindUnique.mockResolvedValue(reference)
    const result = await addOwnedBibliographicReference('project-1', 'profile-1', '10.1000/example')
    expect(result).toEqual(reference)
    expect(mocks.referenceCreate).not.toHaveBeenCalled()
  })

  it('reconcilia uma corrida de inserção pelo índice único do projeto', async () => {
    mocks.byDoi.mockResolvedValue(crossref)
    mocks.transaction.mockRejectedValueOnce({ code: 'P2002' })
    mocks.referenceFindUnique.mockResolvedValue(reference)
    const result = await addOwnedBibliographicReference('project-1', 'profile-1', '10.1000/example')
    expect(result).toEqual(reference)
    expect(mocks.referenceCreate).not.toHaveBeenCalled()
  })

  it('preserva ownership na edição e remoção da nota', async () => {
    mocks.referenceUpdateMany.mockResolvedValue({ count: 1 })
    mocks.referenceFindFirst.mockResolvedValue({ ...reference, note: 'Nota editada.' })
    expect(await updateOwnedBibliographicReferenceNote('project-1', 'profile-1', 'reference-1', 'Nota editada.')).toMatchObject({ note: 'Nota editada.' })
    expect(mocks.referenceUpdateMany).toHaveBeenCalledWith({ where: { id: 'reference-1', projectId: 'project-1', profileId: 'profile-1' }, data: { note: 'Nota editada.' } })
    mocks.referenceDeleteMany.mockResolvedValue({ count: 0 })
    expect(await removeOwnedBibliographicReference('project-1', 'other-profile', 'reference-1')).toBe(false)
    expect(mocks.referenceDeleteMany).toHaveBeenCalledWith({ where: { id: 'reference-1', projectId: 'project-1', profileId: 'other-profile' } })
  })

  it('não grava quando a fonte externa falha e limita nota autoral', async () => {
    mocks.byDoi.mockRejectedValue(new CrossrefLiteratureError('UNAVAILABLE', 'indisponível'))
    await expect(addOwnedBibliographicReference('project-1', 'profile-1', '10.1000/example')).rejects.toBeInstanceOf(CrossrefLiteratureError)
    expect(mocks.referenceCreate).not.toHaveBeenCalled()
    await expect(updateOwnedBibliographicReferenceNote('project-1', 'profile-1', 'reference-1', 'x'.repeat(2_001))).rejects.toMatchObject({ code: 'INVALID_NOTE' })
  })
})
