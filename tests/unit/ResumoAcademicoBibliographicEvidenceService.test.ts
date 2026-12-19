import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  projectFindFirst: vi.fn(),
  progressFindUnique: vi.fn(),
  evidenceFindMany: vi.fn(),
  evidenceFindUnique: vi.fn(),
  evidenceCreate: vi.fn(),
  evidenceUpdateMany: vi.fn(),
  evidenceFindFirst: vi.fn(),
  evidenceDeleteMany: vi.fn(),
  claimFindFirst: vi.fn(),
  referenceFindFirst: vi.fn(),
  textVersionFindFirst: vi.fn(),
  transaction: vi.fn(),
}))

vi.mock('../../src/lib/prisma', () => ({
  prisma: {
    project: { findFirst: mocks.projectFindFirst },
    resumoAcademicoProgress: { findUnique: mocks.progressFindUnique },
    resumoAcademicoBibliographicEvidence: {
      findMany: mocks.evidenceFindMany,
      findUnique: mocks.evidenceFindUnique,
    },
    $transaction: mocks.transaction,
  },
}))

import {
  createOwnedBibliographicEvidence,
  listOwnedBibliographicEvidences,
  removeOwnedBibliographicEvidence,
  updateOwnedBibliographicEvidence,
} from '../../src/services/ResumoAcademicoBibliographicEvidenceService'

const evidence = {
  id: 'evidence-1', projectId: 'project-1', profileId: 'profile-1', referenceId: 'reference-1', claimId: 'claim-1',
  publicationSection: 'Resultados', location: 'p. 42', paraphrase: 'A intervenção foi acompanhada por avaliações formativas.',
  excerpt: 'avaliações formativas', interpretation: 'O resultado pode dialogar com a afirmação registrada.', limitation: 'A amostra é pequena.',
  assessment: 'possivel_apoio', textVersionId: 'version-1', progressRevision: 3, operationId: 'evidence-op-1',
  createdAt: new Date('2026-12-19T12:00:00Z'), updatedAt: new Date('2026-12-19T12:00:00Z'),
  reference: { title: 'Estudo sintético', doi: '10.1000/example' }, claim: { claim: 'A avaliação formativa apoia a aprendizagem.' },
}

const { reference: _reference, claim: _claim, ...evidenceFields } = evidence
const record = {
  ...evidenceFields,
  referenceTitle: evidence.reference.title,
  referenceDoi: evidence.reference.doi,
  claim: evidence.claim.claim,
  stale: false,
}

describe('serviço de matriz de evidências bibliográficas', () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset()
    mocks.projectFindFirst.mockResolvedValue({ id: 'project-1' })
    mocks.progressFindUnique.mockResolvedValue({ revision: 3 })
    mocks.transaction.mockImplementation(async (operation: (tx: unknown) => Promise<unknown>) => operation({
      resumoAcademicoProgress: { findUnique: mocks.progressFindUnique },
      resumoAcademicoBibliographicEvidence: {
        findUnique: mocks.evidenceFindUnique,
        create: mocks.evidenceCreate,
        updateMany: mocks.evidenceUpdateMany,
        findFirst: mocks.evidenceFindFirst,
        deleteMany: mocks.evidenceDeleteMany,
      },
      resumoAcademicoBibliographicClaim: { findFirst: mocks.claimFindFirst },
      resumoAcademicoBibliographicReference: { findFirst: mocks.referenceFindFirst },
      resumoAcademicoTextVersion: { findFirst: mocks.textVersionFindFirst },
    }))
    mocks.evidenceFindUnique.mockResolvedValue(null)
    mocks.evidenceCreate.mockResolvedValue(evidence)
    mocks.evidenceFindMany.mockResolvedValue([evidence])
    mocks.claimFindFirst.mockResolvedValue({ id: 'claim-1', referenceId: 'reference-1' })
    mocks.referenceFindFirst.mockResolvedValue({ id: 'reference-1' })
    mocks.textVersionFindFirst.mockResolvedValue({ id: 'version-1' })
  })

  it('cria uma evidência somente para associação e referência do mesmo projeto', async () => {
    await expect(createOwnedBibliographicEvidence({
      projectId: 'project-1', profileId: 'profile-1', referenceId: 'reference-1', claimId: 'claim-1',
      paraphrase: evidence.paraphrase, interpretation: evidence.interpretation, expectedRevision: 3, operationId: evidence.operationId,
    })).resolves.toMatchObject({ referenceId: 'reference-1', claimId: 'claim-1', assessment: 'possivel_apoio', stale: false })
    expect(mocks.evidenceCreate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ progressRevision: 3, operationId: evidence.operationId, assessment: 'em_analise' }) }))
  })

  it('deduplica retries pelo operationId sem aceitar operação em outro projeto', async () => {
    mocks.evidenceFindUnique.mockResolvedValueOnce(evidence)
    await expect(createOwnedBibliographicEvidence({ projectId: 'project-1', profileId: 'profile-1', referenceId: 'reference-1', claimId: 'claim-1', paraphrase: 'outra', interpretation: 'outra', expectedRevision: 3, operationId: evidence.operationId })).resolves.toMatchObject({ id: 'evidence-1' })
    expect(mocks.evidenceCreate).not.toHaveBeenCalled()
    mocks.evidenceFindUnique.mockResolvedValue({ ...evidence, projectId: 'other-project' })
    await expect(createOwnedBibliographicEvidence({ projectId: 'project-1', profileId: 'profile-1', referenceId: 'reference-1', claimId: 'claim-1', paraphrase: 'outra', interpretation: 'outra', expectedRevision: 3, operationId: evidence.operationId })).rejects.toMatchObject({ code: 'OPERATION_CONFLICT', statusCode: 409 })
  })

  it('rejeita revisão obsoleta e texto excessivo antes de persistir', async () => {
    await expect(createOwnedBibliographicEvidence({ projectId: 'project-1', profileId: 'profile-1', referenceId: 'reference-1', claimId: 'claim-1', paraphrase: evidence.paraphrase, interpretation: evidence.interpretation, expectedRevision: 2, operationId: 'stale-op' })).rejects.toMatchObject({ code: 'STALE_REVISION', statusCode: 409 })
    await expect(createOwnedBibliographicEvidence({ projectId: 'project-1', profileId: 'profile-1', referenceId: 'reference-1', claimId: 'claim-1', paraphrase: 'x'.repeat(4_001), interpretation: evidence.interpretation, expectedRevision: 3, operationId: 'long-op' })).rejects.toMatchObject({ code: 'INVALID_FIELD' })
    expect(mocks.evidenceCreate).not.toHaveBeenCalled()
  })

  it('marca evidência de revisão anterior sem transferi-la', async () => {
    mocks.evidenceFindMany.mockResolvedValue([{ ...evidence, progressRevision: 2 }])
    await expect(listOwnedBibliographicEvidences('project-1', 'profile-1')).resolves.toEqual([{ ...record, progressRevision: 2, stale: true }])
  })

  it('atualiza e remove com ownership e revisão atuais', async () => {
    mocks.evidenceUpdateMany.mockResolvedValue({ count: 1 })
    mocks.evidenceFindFirst.mockResolvedValue({ ...evidence, interpretation: 'Atualizada', assessment: 'inconclusiva' })
    await expect(updateOwnedBibliographicEvidence({ projectId: 'project-1', profileId: 'profile-1', evidenceId: 'evidence-1', expectedRevision: 3, interpretation: 'Atualizada', assessment: 'inconclusiva' })).resolves.toMatchObject({ interpretation: 'Atualizada', assessment: 'inconclusiva' })
    mocks.evidenceDeleteMany.mockResolvedValue({ count: 0 })
    await expect(removeOwnedBibliographicEvidence('project-1', 'other-profile', 'evidence-1', 3)).resolves.toBe(false)
  })

  it('não permite cruzar referência e afirmação de projetos diferentes', async () => {
    mocks.claimFindFirst.mockResolvedValue({ id: 'claim-1', referenceId: 'other-reference' })
    await expect(createOwnedBibliographicEvidence({ projectId: 'project-1', profileId: 'profile-1', referenceId: 'reference-1', claimId: 'claim-1', paraphrase: evidence.paraphrase, interpretation: evidence.interpretation, expectedRevision: 3, operationId: 'cross-project-op' })).resolves.toBeUndefined()
    expect(mocks.evidenceCreate).not.toHaveBeenCalled()
  })
})
