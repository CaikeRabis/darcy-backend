import { beforeEach, describe, expect, it, vi } from 'vitest'

const transaction = vi.hoisted(() => vi.fn())
vi.mock('../../src/lib/prisma', () => ({ prisma: { $transaction: transaction } }))

import {
  createScientificReview,
  decideScientificReview,
  listOwnedScientificReviews,
  ScientificReviewDecisionConflictError,
  ScientificReviewRevisionConflictError,
} from '../../src/services/ScientificReviewService'

const diagnosis = {
  projectId: 'project-1', analyzedRevision: 2,
  findings: [{
    category: 'tensao', elements: ['problema', 'objetivo_geral'],
    evidence: [{ id: 'problema', state: 'confirmado', origin: 'decisao_autoral', excerpt: 'Problema persistido' }],
    explanation: 'A relação precisa ser explicitada.', guidingQuestion: 'Qual relação você pretende testar?',
    methodologicalAlternatives: ['Explicite a relação na seção de contexto.'],
  }],
}

function review(overrides: Record<string, unknown> = {}) {
  return {
    id: 'review-1', projectId: 'project-1', profileId: 'profile-a', diagnosisId: 'diagnosis-1',
    analyzedRevision: 2, findingIndex: 0, scopeKey: 'diagnostico.resumo', section: null,
    anchorText: 'Problema persistido', observation: 'A relação precisa ser explicitada.',
    rationale: 'Qual relação você pretende testar?', suggestion: 'Explicite a relação na seção de contexto.',
    decision: 'pendente', decisionNote: null, creationOperationId: 'create-op', decisionOperationId: null,
    createdAt: new Date('2026-12-12T12:00:00.000Z'), updatedAt: new Date('2026-12-12T12:00:00.000Z'), decidedAt: null,
    ...overrides,
  }
}

function database(overrides: Record<string, any> = {}) {
  const reviewDb = {
    findUnique: vi.fn().mockResolvedValue(null),
    findFirst: vi.fn().mockResolvedValue(review()),
    findMany: vi.fn().mockResolvedValue([review()]),
    create: vi.fn().mockImplementation(async ({ data }: { data: Record<string, unknown> }) => review(data)),
    update: vi.fn().mockImplementation(async ({ data }: { data: Record<string, unknown> }) => review(data)),
  }
  return {
    ...overrides,
    project: overrides.project ?? { findFirst: vi.fn().mockResolvedValue({ id: 'project-1' }) },
    resumoAcademicoScientificDiagnosis: overrides.resumoAcademicoScientificDiagnosis ?? { findFirst: vi.fn().mockResolvedValue({ id: 'diagnosis-1', diagnosis, analyzedRevision: 2 }) },
    resumoAcademicoScientificReview: { ...reviewDb, ...(overrides.resumoAcademicoScientificReview ?? {}) },
    resumoAcademicoProgress: overrides.resumoAcademicoProgress ?? { findUnique: vi.fn().mockResolvedValue({ revision: 2 }) },
    resumoAcademicoHistoryEvent: overrides.resumoAcademicoHistoryEvent ?? {
      findFirst: vi.fn().mockResolvedValue({ sequence: 3 }),
      create: vi.fn().mockResolvedValue({ id: 'event-1' }),
    },
  }
}

describe('ScientificReviewService', () => {
  beforeEach(() => transaction.mockReset().mockImplementation((...args: unknown[]) => {
    const callback = args.find((item): item is (db: unknown) => unknown => typeof item === 'function')
    return callback?.(database())
  }))

  it('cria uma observação derivada do diagnóstico e preserva a âncora verificável', async () => {
    const result = await createScientificReview('project-1', 'profile-a', 'diagnosis-1', 0, 'create-op')
    expect(result).toMatchObject({ diagnosisId: 'diagnosis-1', findingIndex: 0, scopeKey: 'diagnostico.resumo', decision: 'pendente' })
  })

  it('é idempotente por operação de criação', async () => {
    const db = database({ resumoAcademicoScientificReview: { findUnique: vi.fn().mockResolvedValue(review({ id: 'existing' })) } })
    transaction.mockImplementation((...args: unknown[]) => (args.find((item): item is (value: unknown) => unknown => typeof item === 'function'))?.(db))
    await expect(createScientificReview('project-1', 'profile-a', 'diagnosis-1', 0, 'create-op')).resolves.toMatchObject({ id: 'existing' })
    expect(db.resumoAcademicoScientificReview.create).not.toHaveBeenCalled()
  })

  it('isola ownership e diagnóstico pertencente ao mesmo projeto', async () => {
    const db = database({ project: { findFirst: vi.fn().mockResolvedValue(null) } })
    transaction.mockImplementation((...args: unknown[]) => (args.find((item): item is (value: unknown) => unknown => typeof item === 'function'))?.(db))
    await expect(createScientificReview('project-1', 'profile-b', 'diagnosis-1', 0, 'create-op')).resolves.toBeUndefined()
  })

  it('rejeita comentário derivado de diagnóstico obsoleto', async () => {
    const db = database({ resumoAcademicoProgress: { findUnique: vi.fn().mockResolvedValue({ revision: 3 }) } })
    transaction.mockImplementation((...args: unknown[]) => (args.find((item): item is (value: unknown) => unknown => typeof item === 'function'))?.(db))
    await expect(createScientificReview('project-1', 'profile-a', 'diagnosis-1', 0, 'create-op')).rejects.toBeInstanceOf(ScientificReviewRevisionConflictError)
  })

  it('registra aceite e evento sem alterar o progresso', async () => {
    const db = database()
    transaction.mockImplementation((...args: unknown[]) => (args.find((item): item is (value: unknown) => unknown => typeof item === 'function'))?.(db))
    const result = await decideScientificReview('project-1', 'profile-a', 'review-1', 'aceito', 2, 'decision-op')
    expect(result).toMatchObject({ decision: 'aceito' })
    expect(db.resumoAcademicoHistoryEvent.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ type: 'revisao_comentada_decidida' }) }))
    expect(db.resumoAcademicoProgress.findUnique).toHaveBeenCalled()
  })

  it('rejeita decisão para revisão obsoleta', async () => {
    const db = database({ resumoAcademicoProgress: { findUnique: vi.fn().mockResolvedValue({ revision: 3 }) } })
    transaction.mockImplementation((...args: unknown[]) => (args.find((item): item is (value: unknown) => unknown => typeof item === 'function'))?.(db))
    await expect(decideScientificReview('project-1', 'profile-a', 'review-1', 'rejeitado', 2, 'decision-op')).rejects.toBeInstanceOf(ScientificReviewRevisionConflictError)
  })

  it('não permite trocar uma decisão já registrada por outra', async () => {
    const db = database({ resumoAcademicoScientificReview: { findFirst: vi.fn().mockResolvedValue(review({ decision: 'aceito', decisionOperationId: 'old-op' })) } })
    transaction.mockImplementation((...args: unknown[]) => (args.find((item): item is (value: unknown) => unknown => typeof item === 'function'))?.(db))
    await expect(decideScientificReview('project-1', 'profile-a', 'review-1', 'rejeitado', 2, 'new-op')).rejects.toBeInstanceOf(ScientificReviewDecisionConflictError)
  })

  it('lista somente observações do projeto pertencente ao perfil', async () => {
    await expect(listOwnedScientificReviews('project-1', 'profile-a')).resolves.toHaveLength(1)
  })
})
