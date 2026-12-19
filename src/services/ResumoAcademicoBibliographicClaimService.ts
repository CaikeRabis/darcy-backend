import { Prisma, ProjectType, ResumoAcademicoBibliographicAssessmentState, ResumoAcademicoSection } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../lib/prisma'

export const BIBLIOGRAPHIC_CLAIM_MAX_LENGTH = 4_000
export const BIBLIOGRAPHIC_CLAIM_NOTE_MAX_LENGTH = 2_000

const ClaimSchema = z.string().trim().min(1).max(BIBLIOGRAPHIC_CLAIM_MAX_LENGTH)
const NoteSchema = z.string().trim().max(BIBLIOGRAPHIC_CLAIM_NOTE_MAX_LENGTH)
const OperationSchema = z.string().trim().min(1).max(120)

export class BibliographicClaimError extends Error {
  constructor(
    public readonly code: 'NOT_FOUND' | 'INVALID_CLAIM' | 'INVALID_NOTE' | 'STALE_REVISION' | 'OPERATION_CONFLICT' | 'REFERENCE_IN_USE',
    message: string,
    public readonly statusCode = 400,
  ) {
    super(message)
    this.name = 'BibliographicClaimError'
  }
}

export type BibliographicClaimState =
  | 'fonte_localizada'
  | 'pertinencia_em_avaliacao'
  | 'analise_declarada'
  | 'sustentacao_nao_confirmada'

export interface BibliographicClaimRecord {
  id: string
  projectId: string
  profileId: string
  referenceId: string
  referenceTitle: string | null
  referenceDoi: string | null
  claim: string
  note: string | null
  assessmentState: BibliographicClaimState
  section: ResumoAcademicoSection | null
  textVersionId: string | null
  progressRevision: number
  operationId: string
  createdAt: Date
  updatedAt: Date
}

const claimSelect = {
  id: true,
  projectId: true,
  profileId: true,
  referenceId: true,
  claim: true,
  note: true,
  assessmentState: true,
  section: true,
  textVersionId: true,
  progressRevision: true,
  operationId: true,
  createdAt: true,
  updatedAt: true,
  reference: { select: { title: true, doi: true } },
} satisfies Prisma.ResumoAcademicoBibliographicClaimSelect

type SelectedClaim = Prisma.ResumoAcademicoBibliographicClaimGetPayload<{ select: typeof claimSelect }>

function normalizeClaim(value: string): string {
  const parsed = ClaimSchema.safeParse(value)
  if (!parsed.success) throw new BibliographicClaimError('INVALID_CLAIM', 'A afirmação deve conter entre 1 e 4.000 caracteres.')
  return parsed.data
}

function normalizeNote(value: string | undefined): string | null | undefined {
  if (value === undefined) return undefined
  const parsed = NoteSchema.safeParse(value)
  if (!parsed.success) throw new BibliographicClaimError('INVALID_NOTE', 'A nota excede o limite permitido.')
  return parsed.data || null
}

function normalizeOperation(value: string): string {
  const parsed = OperationSchema.safeParse(value)
  if (!parsed.success) throw new BibliographicClaimError('OPERATION_CONFLICT', 'A operação precisa de um identificador válido.')
  return parsed.data
}

function toRecord(claim: SelectedClaim): BibliographicClaimRecord {
  return {
    id: claim.id,
    projectId: claim.projectId,
    profileId: claim.profileId,
    referenceId: claim.referenceId,
    referenceTitle: claim.reference.title,
    referenceDoi: claim.reference.doi,
    claim: claim.claim,
    note: claim.note,
    assessmentState: claim.assessmentState as BibliographicClaimState,
    section: claim.section,
    textVersionId: claim.textVersionId,
    progressRevision: claim.progressRevision,
    operationId: claim.operationId,
    createdAt: claim.createdAt,
    updatedAt: claim.updatedAt,
  }
}

async function ownedProject(projectId: string, profileId: string) {
  return prisma.project.findFirst({ where: { id: projectId, profileId, type: ProjectType.resumo_academico }, select: { id: true } })
}

async function currentRevision(database: Pick<Prisma.TransactionClient, 'resumoAcademicoProgress'>, projectId: string): Promise<number> {
  const progress = await database.resumoAcademicoProgress.findUnique({ where: { projectId }, select: { revision: true } })
  return progress?.revision ?? 0
}

function staleRevision(expectedRevision: number, actualRevision: number): never | void {
  if (expectedRevision !== actualRevision) {
    throw new BibliographicClaimError('STALE_REVISION', 'A revisão do texto mudou; recarregue o projeto antes de registrar a relação.', 409)
  }
}

export async function listOwnedBibliographicClaims(projectId: string, profileId: string): Promise<BibliographicClaimRecord[] | undefined> {
  if (!(await ownedProject(projectId, profileId))) return undefined
  const claims = await prisma.resumoAcademicoBibliographicClaim.findMany({
    where: { projectId, profileId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    select: claimSelect,
  })
  return claims.map(toRecord)
}

export async function createOwnedBibliographicClaim(input: {
  projectId: string
  profileId: string
  referenceId: string
  claim: string
  note?: string
  assessmentState?: BibliographicClaimState
  section?: ResumoAcademicoSection
  textVersionId?: string
  expectedRevision: number
  operationId: string
}): Promise<BibliographicClaimRecord | undefined> {
  const claim = normalizeClaim(input.claim)
  const note = normalizeNote(input.note)
  const operationId = normalizeOperation(input.operationId)
  if (!Number.isInteger(input.expectedRevision) || input.expectedRevision < 0) {
    throw new BibliographicClaimError('STALE_REVISION', 'A revisão esperada é inválida.', 400)
  }
  const project = await ownedProject(input.projectId, input.profileId)
  if (!project) return undefined

  try {
    return await prisma.$transaction(async (transaction) => {
      const existingOperation = await transaction.resumoAcademicoBibliographicClaim.findUnique({ where: { operationId }, select: claimSelect })
      if (existingOperation) {
        if (existingOperation.projectId !== project.id || existingOperation.profileId !== input.profileId) {
          throw new BibliographicClaimError('OPERATION_CONFLICT', 'A operação já foi utilizada em outro contexto.', 409)
        }
        return toRecord(existingOperation)
      }

      const actualRevision = await currentRevision(transaction, project.id)
      staleRevision(input.expectedRevision, actualRevision)

      const reference = await transaction.resumoAcademicoBibliographicReference.findFirst({
        where: { id: input.referenceId, projectId: project.id, profileId: input.profileId },
        select: { id: true },
      })
      if (!reference) return undefined

      if (input.textVersionId) {
        const textVersion = await transaction.resumoAcademicoTextVersion.findFirst({ where: { id: input.textVersionId, projectId: project.id }, select: { id: true } })
        if (!textVersion) return undefined
      }

      const created = await transaction.resumoAcademicoBibliographicClaim.create({
        data: {
          projectId: project.id,
          profileId: input.profileId,
          referenceId: input.referenceId,
          claim,
          note: note ?? null,
          assessmentState: input.assessmentState ?? ResumoAcademicoBibliographicAssessmentState.pertinencia_em_avaliacao,
          section: input.section,
          textVersionId: input.textVersionId,
          progressRevision: actualRevision,
          operationId,
        },
        select: claimSelect,
      })
      return toRecord(created)
    })
  } catch (error) {
    if (error instanceof BibliographicClaimError) throw error
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
      const existing = await prisma.resumoAcademicoBibliographicClaim.findUnique({ where: { operationId }, select: claimSelect })
      if (existing && existing.projectId === input.projectId && existing.profileId === input.profileId) return toRecord(existing)
    }
    throw error
  }
}

export async function updateOwnedBibliographicClaim(
  projectId: string,
  profileId: string,
  claimId: string,
  update: { note?: string; assessmentState?: BibliographicClaimState },
): Promise<BibliographicClaimRecord | undefined> {
  const note = normalizeNote(update.note)
  const data: Prisma.ResumoAcademicoBibliographicClaimUpdateManyMutationInput = {}
  if (update.note !== undefined) data.note = note
  if (update.assessmentState !== undefined) data.assessmentState = update.assessmentState
  if (Object.keys(data).length === 0) throw new BibliographicClaimError('INVALID_NOTE', 'Nenhuma alteração foi informada.')
  const result = await prisma.resumoAcademicoBibliographicClaim.updateMany({ where: { id: claimId, projectId, profileId }, data })
  if (result.count === 0) return undefined
  const updated = await prisma.resumoAcademicoBibliographicClaim.findFirst({ where: { id: claimId, projectId, profileId }, select: claimSelect })
  return updated ? toRecord(updated) : undefined
}

export async function removeOwnedBibliographicClaim(projectId: string, profileId: string, claimId: string): Promise<boolean> {
  const result = await prisma.resumoAcademicoBibliographicClaim.deleteMany({ where: { id: claimId, projectId, profileId } })
  return result.count > 0
}
