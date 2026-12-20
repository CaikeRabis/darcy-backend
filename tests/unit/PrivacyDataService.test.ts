import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  projectFindFirst: vi.fn(),
  transaction: vi.fn(),
  requestFindFirst: vi.fn(),
}))

vi.mock('../../src/lib/prisma', () => ({
  prisma: {
    project: { findFirst: mocks.projectFindFirst },
    privacyDeletionRequest: { findFirst: mocks.requestFindFirst },
    $transaction: mocks.transaction,
  },
}))

import { exportOwnedProjectData, getOwnedProjectDeletionRequest, requestOwnedProjectDeletion } from '../../src/services/PrivacyDataService'

const baseProject = {
  id: 'project-1', profileId: 'profile-1', title: 'Projeto sintético', field: 'Educação', type: 'resumo_academico',
  createdAt: new Date('2026-12-20T10:00:00.000Z'), updatedAt: new Date('2026-12-20T10:00:00.000Z'),
  resumoAcademicoProgress: { id: 'progress-1', projectId: 'project-1', progress: { tema: 'Tema', access_token: 'não exportar' }, revision: 2, createdAt: new Date(), updatedAt: new Date() },
  resumoAcademicoHistory: [], resumoAcademicoTextVersions: [], resumoAcademicoScientificDiagnoses: [], resumoAcademicoScientificReviews: [], bibliographicReferences: [],
}

const deletion = { id: 'deletion-1', projectId: 'project-1', profileId: 'profile-1', scope: 'project', status: 'pendente' as const, requestedAt: new Date('2026-12-20T10:00:00.000Z'), reviewedAt: null, completedAt: null, createdAt: new Date(), updatedAt: new Date() }

describe('PrivacyDataService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.projectFindFirst.mockResolvedValue(baseProject)
    mocks.requestFindFirst.mockResolvedValue(deletion)
    mocks.transaction.mockImplementation(async (operation: (tx: unknown) => Promise<unknown>) => operation({
      project: { findFirst: vi.fn().mockResolvedValue({ id: 'project-1' }) },
      privacyDeletionRequest: {
        findUnique: vi.fn().mockResolvedValue(deletion),
        update: vi.fn().mockResolvedValue(deletion),
        create: vi.fn().mockResolvedValue(deletion),
      },
    }))
  })

  it('exporta somente o projeto autenticado em schema versionado e remove chaves sensíveis', async () => {
    const result = await exportOwnedProjectData('project-1', 'profile-1')
    expect(result?.schemaVersion).toBe('darcy-project-export-v1')
    expect(result?.project.id).toBe('project-1')
    expect(result?.resumoAcademico.progress?.progress).toEqual({ tema: 'Tema' })
    expect(JSON.stringify(result)).not.toContain('access_token')
    expect(mocks.projectFindFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'project-1', profileId: 'profile-1', type: 'resumo_academico' } }))
  })

  it('não exporta projeto de outro perfil', async () => {
    mocks.projectFindFirst.mockResolvedValue(null)
    await expect(exportOwnedProjectData('project-1', 'profile-b')).resolves.toBeUndefined()
  })

  it('registra uma solicitação idempotente sem excluir dados', async () => {
    const result = await requestOwnedProjectDeletion('project-1', 'profile-1', true)
    expect(result).toMatchObject({ id: 'deletion-1', projectId: 'project-1', status: 'pendente' })
    expect(mocks.transaction).toHaveBeenCalledOnce()
  })

  it('exige confirmação explícita e não permite solicitação sem ownership', async () => {
    await expect(requestOwnedProjectDeletion('project-1', 'profile-1', false)).rejects.toThrow('CONFIRMATION_REQUIRED')
    mocks.transaction.mockImplementationOnce(async (operation: (tx: unknown) => Promise<unknown>) => operation({ project: { findFirst: vi.fn().mockResolvedValue(null) } }))
    await expect(requestOwnedProjectDeletion('other-project', 'profile-b', true)).resolves.toBeUndefined()
  })

  it('consulta somente a solicitação do projeto e perfil informados', async () => {
    const result = await getOwnedProjectDeletionRequest('project-1', 'profile-1')
    expect(result).toMatchObject({ id: 'deletion-1', projectId: 'project-1' })
    expect(mocks.requestFindFirst).toHaveBeenCalledWith({ where: { projectId: 'project-1', profileId: 'profile-1' } })
  })
})
