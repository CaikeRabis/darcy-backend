import { Prisma, ProjectType, ResumoAcademicoEventActor, ResumoAcademicoEventType, ResumoAcademicoScientificReviewDecision } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../lib/prisma'
import { ScientificDiagnosisSchema, type ScientificDiagnosis } from '../schemas/scientificDiagnosis.schema'

const ReviewDecisionSchema = z.enum(['aceito', 'rejeitado'])
const OperationIdSchema = z.string().trim().min(1).max(120)
const DecisionNoteSchema = z.string().trim().max(1_000).optional()
const MAX_ATTEMPTS = 3

export type ScientificReviewDecision = z.infer<typeof ReviewDecisionSchema>

export interface ScientificReviewRecord {
  id: string
  projectId: string
  profileId: string
  diagnosisId: string
  analyzedRevision: number
  findingIndex: number
  scopeKey: string
  section: string | null
  anchorText: string | null
  observation: string
  rationale: string
  suggestion: string | null
  decision: 'pendente' | 'aceito' | 'rejeitado'
  decisionNote: string | null
  createdAt: Date
  updatedAt: Date
  decidedAt: Date | null
}

export class ScientificReviewRevisionConflictError extends Error {
  constructor(public readonly revision: number) {
    super('A revisão da observação científica deixou de ser a revisão atual do projeto.')
    this.name = 'ScientificReviewRevisionConflictError'
  }
}

export class ScientificReviewDecisionConflictError extends Error {
  constructor() {
    super('A observação científica já possui outra decisão autoral.')
    this.name = 'ScientificReviewDecisionConflictError'
  }
}

type ReviewDatabase = Pick<Prisma.TransactionClient,
  'project' | 'resumoAcademicoScientificDiagnosis' | 'resumoAcademicoScientificReview' |
  'resumoAcademicoProgress' | 'resumoAcademicoHistoryEvent'
>

const reviewSelect = {
  id: true,
  projectId: true,
  profileId: true,
  diagnosisId: true,
  analyzedRevision: true,
  findingIndex: true,
  scopeKey: true,
  section: true,
  anchorText: true,
  observation: true,
  rationale: true,
  suggestion: true,
  decision: true,
  creationOperationId: true,
  decisionOperationId: true,
  decisionNote: true,
  createdAt: true,
  updatedAt: true,
  decidedAt: true,
} satisfies Prisma.ResumoAcademicoScientificReviewSelect

type SelectedReview = Prisma.ResumoAcademicoScientificReviewGetPayload<{ select: typeof reviewSelect }>

function isRetryable(error: unknown): boolean {
  return Boolean(error && typeof error === 'object' && 'code' in error &&
    ((error as { code?: unknown }).code === 'P2034' || (error as { code?: unknown }).code === 'P2002'))
}

function toRecord(row: SelectedReview): ScientificReviewRecord {
  return {
    id: row.id,
    projectId: row.projectId,
    profileId: row.profileId,
    diagnosisId: row.diagnosisId,
    analyzedRevision: row.analyzedRevision,
    findingIndex: row.findingIndex,
    scopeKey: row.scopeKey,
    section: row.section,
    anchorText: row.anchorText,
    observation: row.observation,
    rationale: row.rationale,
    suggestion: row.suggestion,
    decision: row.decision,
    decisionNote: row.decisionNote,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    decidedAt: row.decidedAt,
  }
}

async function ownedProject(database: ReviewDatabase, projectId: string, profileId: string): Promise<{ id: string } | null> {
  return database.project.findFirst({
    where: { id: projectId, profileId, type: ProjectType.resumo_academico },
    select: { id: true },
  })
}

function findingFor(diagnosis: ScientificDiagnosis, findingIndex: number) {
  const finding = diagnosis.findings[findingIndex]
  if (!finding) return undefined
  const anchor = finding.evidence.find((evidence) => evidence.excerpt?.trim())?.excerpt?.trim() ?? null
  return {
    scopeKey: 'diagnostico.resumo',
    section: null,
    anchorText: anchor ? anchor.slice(0, 500) : null,
    observation: finding.explanation,
    rationale: finding.guidingQuestion,
    suggestion: finding.methodologicalAlternatives?.[0] ?? null,
  }
}

async function createInTransaction(
  database: ReviewDatabase,
  projectId: string,
  profileId: string,
  diagnosisId: string,
  findingIndex: number,
  operationId: string,
): Promise<ScientificReviewRecord | undefined> {
  const project = await ownedProject(database, projectId, profileId)
  if (!project) return undefined

  const existingOperation = await database.resumoAcademicoScientificReview.findUnique({
    where: { creationOperationId: operationId },
    select: reviewSelect,
  })
  if (existingOperation) {
    if (existingOperation.projectId !== project.id || existingOperation.diagnosisId !== diagnosisId) return undefined
    return toRecord(existingOperation)
  }

  const diagnosis = await database.resumoAcademicoScientificDiagnosis.findFirst({
    where: { id: diagnosisId, projectId: project.id, profileId },
    select: { id: true, diagnosis: true, analyzedRevision: true },
  })
  if (!diagnosis) return undefined
  const parsed = ScientificDiagnosisSchema.safeParse(diagnosis.diagnosis)
  if (!parsed.success || parsed.data.projectId !== project.id || parsed.data.analyzedRevision !== diagnosis.analyzedRevision) return undefined
  const progress = await database.resumoAcademicoProgress.findUnique({
    where: { projectId: project.id },
    select: { revision: true },
  })
  if ((progress?.revision ?? 0) !== diagnosis.analyzedRevision) {
    throw new ScientificReviewRevisionConflictError(progress?.revision ?? 0)
  }
  const finding = findingFor(parsed.data, findingIndex)
  if (!finding) return undefined

  const created = await database.resumoAcademicoScientificReview.create({
    data: {
      projectId: project.id,
      profileId,
      diagnosisId: diagnosis.id,
      analyzedRevision: diagnosis.analyzedRevision,
      findingIndex,
      scopeKey: finding.scopeKey,
      section: finding.section,
      anchorText: finding.anchorText,
      observation: finding.observation,
      rationale: finding.rationale,
      suggestion: finding.suggestion,
      creationOperationId: operationId,
    },
    select: reviewSelect,
  })
  return toRecord(created)
}

export async function createScientificReview(
  projectId: string,
  profileId: string,
  diagnosisId: string,
  findingIndex: number,
  operationId: string,
): Promise<ScientificReviewRecord | undefined> {
  const parsedIndex = z.number().int().min(0).max(7).parse(findingIndex)
  const parsedOperation = OperationIdSchema.parse(operationId)
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      return await prisma.$transaction((transaction) => createInTransaction(transaction, projectId, profileId, diagnosisId, parsedIndex, parsedOperation), {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      })
    } catch (error) {
      if (!isRetryable(error) || attempt === MAX_ATTEMPTS - 1) throw error
    }
  }
  throw new Error('A criação da revisão científica excedeu as tentativas permitidas.')
}

export async function listOwnedScientificReviews(
  projectId: string,
  profileId: string,
  diagnosisId?: string,
): Promise<ScientificReviewRecord[] | undefined> {
  return prisma.$transaction(async (transaction) => {
    const project = await ownedProject(transaction, projectId, profileId)
    if (!project) return undefined
    const rows = await transaction.resumoAcademicoScientificReview.findMany({
      where: { projectId: project.id, ...(diagnosisId ? { diagnosisId } : {}) },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: reviewSelect,
    })
    return rows.map(toRecord)
  })
}

export async function decideScientificReview(
  projectId: string,
  profileId: string,
  reviewId: string,
  decision: ScientificReviewDecision,
  expectedRevision: number,
  operationId: string,
  decisionNote?: string,
): Promise<ScientificReviewRecord | undefined> {
  const parsedDecision = ReviewDecisionSchema.parse(decision)
  const parsedRevision = z.number().int().nonnegative().parse(expectedRevision)
  const parsedOperation = OperationIdSchema.parse(operationId)
  const parsedNote = DecisionNoteSchema.parse(decisionNote)

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      return await prisma.$transaction(async (transaction) => {
        const project = await ownedProject(transaction, projectId, profileId)
        if (!project) return undefined
        const review = await transaction.resumoAcademicoScientificReview.findFirst({
          where: { id: reviewId, projectId: project.id, profileId },
          select: reviewSelect,
        })
        if (!review) return undefined

        if (review.decision !== ResumoAcademicoScientificReviewDecision.pendente) {
          if (review.decision === parsedDecision && review.decisionOperationId === parsedOperation) return toRecord(review)
          throw new ScientificReviewDecisionConflictError()
        }

        const progress = await transaction.resumoAcademicoProgress.findUnique({
          where: { projectId: project.id },
          select: { revision: true },
        })
        const currentRevision = progress?.revision ?? 0
        if (currentRevision !== parsedRevision || review.analyzedRevision !== parsedRevision) {
          throw new ScientificReviewRevisionConflictError(currentRevision)
        }

        const updated = await transaction.resumoAcademicoScientificReview.update({
          where: { id: review.id },
          data: {
            decision: parsedDecision,
            decisionNote: parsedNote,
            decisionOperationId: parsedOperation,
            decidedAt: new Date(),
          },
          select: reviewSelect,
        })

        const lastEvent = await transaction.resumoAcademicoHistoryEvent.findFirst({
          where: { projectId: project.id },
          orderBy: { sequence: 'desc' },
          select: { sequence: true },
        })
        await transaction.resumoAcademicoHistoryEvent.create({
          data: {
            id: `scientific-review-${review.id}-${parsedDecision}`,
            projectId: project.id,
            sequence: (lastEvent?.sequence ?? 0) + 1,
            type: ResumoAcademicoEventType.revisao_comentada_decidida,
            actor: ResumoAcademicoEventActor.pesquisador,
            summary: `Sugestão de revisão científica ${parsedDecision} pelo pesquisador (observação ${review.id}).`,
          },
        })
        return toRecord(updated)
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    } catch (error) {
      if (!isRetryable(error) || attempt === MAX_ATTEMPTS - 1) throw error
    }
  }
  throw new Error('A decisão da revisão científica excedeu as tentativas permitidas.')
}
