import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  projectFindFirst: vi.fn(),
  claimFindMany: vi.fn(),
  claimFindUnique: vi.fn(),
  claimCreate: vi.fn(),
  claimUpdateMany: vi.fn(),
  claimFindFirst: vi.fn(),
  claimDeleteMany: vi.fn(),
  progressFindUnique: vi.fn(),
  referenceFindFirst: vi.fn(),
  textVersionFindFirst: vi.fn(),
  transaction: vi.fn(),
}))

vi.mock('../../src/lib/prisma', () => ({
  prisma: {
    project: { findFirst: mocks.projectFindFirst },
    resumoAcademicoBibliographicClaim: {
      findMany: mocks.claimFindMany,
      findUnique: mocks.claimFindUnique,
      create: mocks.claimCreate,
      updateMany: mocks.claimUpdateMany,
      findFirst: mocks.claimFindFirst,
      deleteMany: mocks.claimDeleteMany,
    },
    $transaction: mocks.transaction,
  },
}))

import {
  createOwnedBibliographicClaim,
  listOwnedBibliographicClaims,
  removeOwnedBibliographicClaim,
  updateOwnedBibliographicClaim,
} from '../../src/services/ResumoAcademicoBibliographicClaimService'

const claim = {
  id: 'claim-1', projectId: 'project-1', profileId: 'profile-1', referenceId: 'reference-1',
  claim: 'A avaliação formativa pode apoiar a aprendizagem.', note: 'Conferir o método.',
  assessmentState: 'pertinencia_em_avaliacao', section: 'fundamentacao_teorica', textVersionId: null,
  progressRevision: 3, operationId: 'op-1', createdAt: new Date('2026-12-18T12:00:00Z'), updatedAt: new Date('2026-12-18T12:00:00Z'),
  reference: { title: 'Estudo sintético', doi: '10.1000/example' },
}

const claimRecord = {
  id: claim.id, projectId: claim.projectId, profileId: claim.profileId, referenceId: claim.referenceId,
  referenceTitle: claim.reference.title, referenceDoi: claim.reference.doi, claim: claim.claim, note: claim.note,
  assessmentState: claim.assessmentState, section: claim.section, textVersionId: claim.textVersionId,
  progressRevision: claim.progressRevision, operationId: claim.operationId, createdAt: claim.createdAt, updatedAt: claim.updatedAt,
}

describe('serviço de relações bibliográficas', () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset()
    mocks.projectFindFirst.mockResolvedValue({ id: 'project-1' })
    mocks.transaction.mockImplementation(async (operation: (tx: unknown) => Promise<unknown>) => operation({
      resumoAcademicoProgress: { findUnique: mocks.progressFindUnique },
      resumoAcademicoBibliographicClaim: { findUnique: mocks.claimFindUnique, create: mocks.claimCreate },
      resumoAcademicoBibliographicReference: { findFirst: mocks.referenceFindFirst },
      resumoAcademicoTextVersion: { findFirst: mocks.textVersionFindFirst },
    }))
    mocks.progressFindUnique.mockResolvedValue({ revision: 3 })
    mocks.referenceFindFirst.mockResolvedValue({ id: 'reference-1' })
    mocks.textVersionFindFirst.mockResolvedValue({ id: 'version-1' })
  })

  it('lista apenas relações pertencentes ao projeto autenticado', async () => {
    mocks.claimFindMany.mockResolvedValue([claim])
    await expect(listOwnedBibliographicClaims('project-1', 'profile-1')).resolves.toEqual([claimRecord])
    expect(mocks.claimFindMany).toHaveBeenCalledWith(expect.objectContaining({ where: { projectId: 'project-1', profileId: 'profile-1' } }))
  })

  it('cria uma relação com estado conservador e reusa operação repetida', async () => {
    mocks.claimFindUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(claim)
    mocks.claimCreate.mockResolvedValue(claim)
    await expect(createOwnedBibliographicClaim({ projectId: 'project-1', profileId: 'profile-1', referenceId: 'reference-1', claim: claim.claim, expectedRevision: 3, operationId: 'op-1' })).resolves.toEqual(claimRecord)
    expect(mocks.claimCreate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ assessmentState: 'pertinencia_em_avaliacao', progressRevision: 3, operationId: 'op-1' }) }))
    mocks.progressFindUnique.mockResolvedValue({ revision: 4 })
    await expect(createOwnedBibliographicClaim({ projectId: 'project-1', profileId: 'profile-1', referenceId: 'reference-1', claim: 'outra afirmação', expectedRevision: 3, operationId: 'op-1' })).resolves.toEqual(claimRecord)
    expect(mocks.claimCreate).toHaveBeenCalledTimes(1)
  })

  it('rejeita revisão obsoleta antes de persistir', async () => {
    await expect(createOwnedBibliographicClaim({ projectId: 'project-1', profileId: 'profile-1', referenceId: 'reference-1', claim: claim.claim, expectedRevision: 2, operationId: 'op-stale' })).rejects.toMatchObject({ code: 'STALE_REVISION', statusCode: 409 })
    expect(mocks.claimCreate).not.toHaveBeenCalled()
  })

  it('preserva ownership na edição e exclusão e limita a nota', async () => {
    mocks.claimUpdateMany.mockResolvedValue({ count: 1 })
    mocks.claimFindFirst.mockResolvedValue({ ...claim, note: 'Atualizada', assessmentState: 'analise_declarada' })
    await expect(updateOwnedBibliographicClaim('project-1', 'profile-1', 'claim-1', { note: 'Atualizada', assessmentState: 'analise_declarada' })).resolves.toMatchObject({ note: 'Atualizada' })
    await expect(updateOwnedBibliographicClaim('project-1', 'profile-1', 'claim-1', { note: 'x'.repeat(2_001) })).rejects.toMatchObject({ code: 'INVALID_NOTE' })
    mocks.claimDeleteMany.mockResolvedValue({ count: 0 })
    await expect(removeOwnedBibliographicClaim('project-1', 'other-profile', 'claim-1')).resolves.toBe(false)
  })

  it('não aceita referência de outro projeto', async () => {
    mocks.referenceFindFirst.mockResolvedValue(null)
    await expect(createOwnedBibliographicClaim({ projectId: 'project-1', profileId: 'profile-1', referenceId: 'other-reference', claim: claim.claim, expectedRevision: 3, operationId: 'op-other' })).resolves.toBeUndefined()
    expect(mocks.claimCreate).not.toHaveBeenCalled()
  })
})
