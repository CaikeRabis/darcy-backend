import { describe, expect, it, vi } from 'vitest'
import type { ResumoAcademicoBibliographicContext } from '../../src/services/ResumoAcademicoBibliographicContextService'

const mocks = vi.hoisted(() => ({ getContext: vi.fn() }))
vi.mock('../../src/services/ResumoAcademicoBibliographicContextService', () => ({ getOwnedResumoAcademicoBibliographicContext: mocks.getContext }))

import { buildResumoAcademicoCriticalReview, getOwnedResumoAcademicoCriticalReview } from '../../src/services/ResumoAcademicoCriticalReviewService'

function context(overrides: Partial<ResumoAcademicoBibliographicContext> = {}): ResumoAcademicoBibliographicContext {
  return {
    projectId: 'project-1', revision: 4,
    references: [{ id: 'ref-1', doi: '10.1234/example', title: 'Fonte sintética', source: 'crossref', verification: { identity: 'verified_identity', relevance: 'suggested_relevance', evidence: 'evidence_not_assessed' }, retrievedAt: new Date('2026-12-19T10:00:00.000Z'), note: null, createdAt: new Date('2026-12-19T10:00:00.000Z'), updatedAt: new Date('2026-12-19T10:00:00.000Z'), claimCount: 2 }],
    claims: [
      { id: 'claim-support', referenceId: 'ref-1', referenceTitle: 'Fonte sintética', referenceDoi: '10.1234/example', claim: 'A afirmação com apoio possível.', note: null, assessmentState: 'pertinencia_em_avaliacao', section: null, textVersionId: null, progressRevision: 4, stale: false, createdAt: new Date(), updatedAt: new Date() },
      { id: 'claim-empty', referenceId: 'ref-1', referenceTitle: 'Fonte sintética', referenceDoi: '10.1234/example', claim: 'A afirmação sem evidência.', note: null, assessmentState: 'pertinencia_em_avaliacao', section: null, textVersionId: null, progressRevision: 4, stale: false, createdAt: new Date(), updatedAt: new Date() },
    ],
    evidences: [
      { id: 'evidence-support', projectId: 'project-1', profileId: 'profile-1', referenceId: 'ref-1', claimId: 'claim-support', referenceTitle: 'Fonte sintética', referenceDoi: '10.1234/example', claim: 'A afirmação com apoio possível.', publicationSection: 'Resultados', location: 'p. 2', paraphrase: 'Paráfrase autoral.', excerpt: null, interpretation: 'Interpretação do pesquisador.', limitation: null, assessment: 'possivel_apoio', textVersionId: null, progressRevision: 4, stale: false, createdAt: new Date(), updatedAt: new Date() },
      { id: 'evidence-stale', projectId: 'project-1', profileId: 'profile-1', referenceId: 'ref-1', claimId: 'claim-support', referenceTitle: 'Fonte sintética', referenceDoi: '10.1234/example', claim: 'A afirmação com apoio possível.', publicationSection: null, location: null, paraphrase: 'Registro anterior.', excerpt: null, interpretation: 'Interpretação anterior.', limitation: 'Limite registrado.', assessment: 'possivel_contraponto', textVersionId: 'version-old', progressRevision: 2, stale: true, createdAt: new Date(), updatedAt: new Date() },
    ],
    summary: { referenceCount: 1, claimCount: 2, pendingAssessmentCount: 2, unconfirmedSupportCount: 0, staleClaimCount: 0, unlinkedReferenceCount: 0, evidenceCount: 2, evidenceInAnalysisCount: 0, possibleSupportCount: 1, possibleCounterpointCount: 1, inconclusiveCount: 0, staleEvidenceCount: 1 },
    limitations: ['Metadados não comprovam sustentação.'],
    ...overrides,
  }
}

describe('ResumoAcademicoCriticalReviewService', () => {
  it('deriva cinco dimensões e não transforma apoio/contraponto em validação', () => {
    const review = buildResumoAcademicoCriticalReview(context())
    const support = review.items.find((item) => item.claimId === 'claim-support')!
    expect(support.assessments).toEqual(['possivel_apoio', 'possivel_contraponto'])
    expect(support.prompts.map((item) => item.dimension)).toEqual(expect.arrayContaining(['correspondencia_tematica', 'natureza_da_evidencia', 'alcance_metodologico', 'limitacoes_contrapontos', 'decisao_autoral']))
    expect(support.prompts.some((item) => /possível apoio/.test(item.question))).toBe(true)
    expect(review.limitations.join(' ')).toMatch(/não constituem validação científica independente/)
  })

  it('orienta uma afirmação sem evidência sem inventar elemento da fonte', () => {
    const review = buildResumoAcademicoCriticalReview(context())
    const item = review.items.find((candidate) => candidate.claimId === 'claim-empty')!
    expect(item.evidenceIds).toEqual([])
    expect(item.prompts.every((prompt) => prompt.status === 'pendencia_observavel')).toBe(true)
    expect(item.prompts.find((prompt) => prompt.dimension === 'natureza_da_evidencia')?.question).toMatch(/Que natureza/)
    expect(review.summary.claimsWithoutEvidenceCount).toBe(1)
  })

  it('preserva sinalização de revisão obsoleta sem transferir o registro', () => {
    const review = buildResumoAcademicoCriticalReview(context())
    const item = review.items.find((candidate) => candidate.claimId === 'claim-support')!
    expect(item.stale).toBe(true)
    expect(item.prompts.some((prompt) => /revisão textual anterior/.test(prompt.question))).toBe(true)
  })

  it('apresenta estado inicial e orientação geral quando não há biblioteca', () => {
    const review = buildResumoAcademicoCriticalReview(context({ references: [], claims: [], evidences: [], summary: { ...context().summary, referenceCount: 0, claimCount: 0, evidenceCount: 0, unlinkedReferenceCount: 0 } }))
    expect(review.items).toEqual([])
    expect(review.generalPrompts[0].status).toBe('orientacao_geral')
    expect(review.generalPrompts[0].question).toMatch(/não há referências/)
  })

  it('reutiliza ownership do contexto e não consulta identidade declarada pelo cliente', async () => {
    mocks.getContext.mockResolvedValue(context())
    const review = await getOwnedResumoAcademicoCriticalReview('project-1', 'profile-1')
    expect(review?.projectId).toBe('project-1')
    expect(mocks.getContext).toHaveBeenCalledWith('project-1', 'profile-1')
    mocks.getContext.mockResolvedValue(undefined)
    await expect(getOwnedResumoAcademicoCriticalReview('other-project', 'profile-2')).resolves.toBeUndefined()
  })
})
