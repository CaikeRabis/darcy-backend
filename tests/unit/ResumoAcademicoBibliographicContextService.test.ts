import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  projectFindFirst: vi.fn(),
  progressFindUnique: vi.fn(),
  referenceFindMany: vi.fn(),
  claimFindMany: vi.fn(),
  evidenceFindMany: vi.fn(),
}))

vi.mock('../../src/lib/prisma', () => ({
  prisma: {
    project: { findFirst: mocks.projectFindFirst },
    resumoAcademicoProgress: { findUnique: mocks.progressFindUnique },
    resumoAcademicoBibliographicReference: { findMany: mocks.referenceFindMany },
    resumoAcademicoBibliographicClaim: { findMany: mocks.claimFindMany },
    resumoAcademicoBibliographicEvidence: { findMany: mocks.evidenceFindMany },
  },
}))

import { getOwnedResumoAcademicoBibliographicContext } from '../../src/services/ResumoAcademicoBibliographicContextService'

const reference = {
  id: 'reference-1', doi: '10.1000/example', title: '<não executar>', source: 'crossref',
  identityVerification: 'verified_identity', relevanceAssessment: 'suggested_relevance', evidenceAssessment: 'evidence_not_assessed',
  retrievedAt: new Date('2026-12-18T12:00:00Z'), note: 'Nota privada', createdAt: new Date('2026-12-18T12:00:00Z'), updatedAt: new Date('2026-12-18T12:00:00Z'),
}

const claim = {
  id: 'claim-1', referenceId: 'reference-1', claim: 'Afirmação do pesquisador.', note: 'Conferir resultados.',
  assessmentState: 'pertinencia_em_avaliacao', section: 'fundamentacao_teorica', textVersionId: 'version-1', progressRevision: 2,
  createdAt: new Date('2026-12-18T12:00:00Z'), updatedAt: new Date('2026-12-18T12:00:00Z'), reference: { title: reference.title, doi: reference.doi },
}

describe('memória bibliográfica contextual', () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset()
    mocks.projectFindFirst.mockResolvedValue({ id: 'project-1' })
    mocks.progressFindUnique.mockResolvedValue({ revision: 3 })
    mocks.referenceFindMany.mockResolvedValue([reference])
    mocks.claimFindMany.mockResolvedValue([claim])
    mocks.evidenceFindMany.mockResolvedValue([])
  })

  it('retorna projeto sem referências sem inferir deficiência científica', async () => {
    mocks.referenceFindMany.mockResolvedValue([])
    mocks.claimFindMany.mockResolvedValue([])
    const context = await getOwnedResumoAcademicoBibliographicContext('project-1', 'profile-1')
    expect(context?.summary).toEqual({ referenceCount: 0, claimCount: 0, pendingAssessmentCount: 0, unconfirmedSupportCount: 0, staleClaimCount: 0, unlinkedReferenceCount: 0, evidenceCount: 0, evidenceInAnalysisCount: 0, possibleSupportCount: 0, possibleCounterpointCount: 0, inconclusiveCount: 0, staleEvidenceCount: 0 })
    expect(context?.limitations).toHaveLength(3)
  })

  it('preserva vínculo, nota, proveniência e marca revisão anterior', async () => {
    const context = await getOwnedResumoAcademicoBibliographicContext('project-1', 'profile-1')
    expect(context?.revision).toBe(3)
    expect(context?.claims[0]).toMatchObject({ claim: claim.claim, note: claim.note, assessmentState: claim.assessmentState, progressRevision: 2, stale: true })
    expect(context?.references[0]).toMatchObject({ doi: reference.doi, source: 'crossref', claimCount: 1 })
  })

  it('distingue avaliação pendente de sustentação não confirmada', async () => {
    mocks.claimFindMany.mockResolvedValue([
      claim,
      { ...claim, id: 'claim-2', referenceId: 'reference-1', assessmentState: 'sustentacao_nao_confirmada', progressRevision: 3 },
      { ...claim, id: 'claim-3', referenceId: 'reference-1', assessmentState: 'analise_declarada', progressRevision: 3 },
    ])
    const context = await getOwnedResumoAcademicoBibliographicContext('project-1', 'profile-1')
    expect(context?.summary.pendingAssessmentCount).toBe(1)
    expect(context?.summary.unconfirmedSupportCount).toBe(1)
    expect(context?.summary.staleClaimCount).toBe(1)
  })

  it('isola ownership antes de consultar a memória', async () => {
    mocks.projectFindFirst.mockResolvedValue(null)
    await expect(getOwnedResumoAcademicoBibliographicContext('project-1', 'profile-b')).resolves.toBeUndefined()
    expect(mocks.referenceFindMany).not.toHaveBeenCalled()
  })

  it('limita a consulta a cem registros e mantém metadados incompletos nulos', async () => {
    mocks.referenceFindMany.mockResolvedValue([{ ...reference, doi: null, title: null }])
    mocks.claimFindMany.mockResolvedValue([])
    const context = await getOwnedResumoAcademicoBibliographicContext('project-1', 'profile-1')
    expect(mocks.referenceFindMany).toHaveBeenCalledWith(expect.objectContaining({ take: 100 }))
    expect(context?.references[0]).toMatchObject({ doi: null, title: null, claimCount: 0 })
  })
})
