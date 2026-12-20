import { Prisma, PrivacyDeletionRequestStatus, ProjectType } from '@prisma/client'
import { prisma } from '../lib/prisma'

export const PRIVACY_EXPORT_SCHEMA_VERSION = 'darcy-project-export-v1'

const SENSITIVE_KEY = /(?:password|senha|token|secret|credential|authorization|api[_-]?key|private[_-]?key|refresh[_-]?token|access[_-]?token)/i

function sanitizeJson(value: Prisma.JsonValue): Prisma.JsonValue {
  if (Array.isArray(value)) return value.map((item) => sanitizeJson(item))
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).filter(([key]) => !SENSITIVE_KEY.test(key)).map(([key, child]) => [key, sanitizeJson(child as Prisma.JsonValue)]))
  }
  return value
}

function iso(value: Date | null): string | null {
  return value?.toISOString() ?? null
}

const exportInclude = {
  resumoAcademicoProgress: true,
  resumoAcademicoHistory: { orderBy: { sequence: 'asc' as const } },
  resumoAcademicoTextVersions: { orderBy: { createdAt: 'asc' as const } },
  resumoAcademicoScientificDiagnoses: { orderBy: { createdAt: 'asc' as const } },
  resumoAcademicoScientificReviews: { orderBy: { createdAt: 'asc' as const } },
  bibliographicReferences: { orderBy: { createdAt: 'asc' as const }, include: { claims: { orderBy: { createdAt: 'asc' as const } }, evidences: { orderBy: { createdAt: 'asc' as const } } } },
} satisfies Prisma.ProjectInclude

type ExportProject = Prisma.ProjectGetPayload<{ include: typeof exportInclude }>

function toExport(project: ExportProject) {
  return {
    schemaVersion: PRIVACY_EXPORT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    project: {
      id: project.id,
      title: project.title,
      field: project.field,
      type: project.type,
      createdAt: iso(project.createdAt),
      updatedAt: iso(project.updatedAt),
    },
    resumoAcademico: {
      progress: project.resumoAcademicoProgress
        ? { id: project.resumoAcademicoProgress.id, projectId: project.resumoAcademicoProgress.projectId, progress: sanitizeJson(project.resumoAcademicoProgress.progress), revision: project.resumoAcademicoProgress.revision, createdAt: iso(project.resumoAcademicoProgress.createdAt), updatedAt: iso(project.resumoAcademicoProgress.updatedAt) }
        : null,
      history: project.resumoAcademicoHistory.map((event) => ({ id: event.id, projectId: event.projectId, sequence: event.sequence, type: event.type, actor: event.actor, section: event.section, summary: event.summary, contentVersionRef: event.contentVersionRef, createdAt: iso(event.createdAt) })),
      textVersions: project.resumoAcademicoTextVersions.map((version) => ({ id: version.id, projectId: version.projectId, scopeKey: version.scopeKey, section: version.section, versionNumber: version.versionNumber, progressRevision: version.progressRevision, origin: version.origin, content: version.content, contentHash: version.contentHash, previousVersionId: version.previousVersionId, sourceEventId: version.sourceEventId, createdAt: iso(version.createdAt) })),
      diagnoses: project.resumoAcademicoScientificDiagnoses.map((diagnosis) => ({ id: diagnosis.id, projectId: diagnosis.projectId, scope: diagnosis.scope, analyzedRevision: diagnosis.analyzedRevision, diagnosis: sanitizeJson(diagnosis.diagnosis), textVersionId: diagnosis.textVersionId, createdAt: iso(diagnosis.createdAt) })),
      reviews: project.resumoAcademicoScientificReviews.map((review) => ({ id: review.id, projectId: review.projectId, diagnosisId: review.diagnosisId, analyzedRevision: review.analyzedRevision, findingIndex: review.findingIndex, scopeKey: review.scopeKey, section: review.section, anchorText: review.anchorText, observation: review.observation, rationale: review.rationale, suggestion: review.suggestion, decision: review.decision, decisionNote: review.decisionNote, createdAt: iso(review.createdAt), updatedAt: iso(review.updatedAt), decidedAt: iso(review.decidedAt) })),
      bibliography: project.bibliographicReferences.map((reference) => ({
        id: reference.id,
        projectId: reference.projectId,
        sourceKey: reference.sourceKey,
        doi: reference.doi,
        title: reference.title,
        authors: sanitizeJson(reference.authors),
        publishedYear: reference.publishedYear,
        containerTitle: reference.containerTitle,
        publicationType: reference.publicationType,
        publisher: reference.publisher,
        url: reference.url,
        source: reference.source,
        identityVerification: reference.identityVerification,
        relevanceAssessment: reference.relevanceAssessment,
        evidenceAssessment: reference.evidenceAssessment,
        retrievedAt: iso(reference.retrievedAt),
        note: reference.note,
        createdAt: iso(reference.createdAt),
        updatedAt: iso(reference.updatedAt),
        claims: reference.claims.map((claim) => ({ id: claim.id, referenceId: claim.referenceId, claim: claim.claim, note: claim.note, assessmentState: claim.assessmentState, section: claim.section, textVersionId: claim.textVersionId, progressRevision: claim.progressRevision, operationId: claim.operationId, createdAt: iso(claim.createdAt), updatedAt: iso(claim.updatedAt) })),
        evidences: reference.evidences.map((evidence) => ({ id: evidence.id, referenceId: evidence.referenceId, claimId: evidence.claimId, publicationSection: evidence.publicationSection, location: evidence.location, paraphrase: evidence.paraphrase, excerpt: evidence.excerpt, interpretation: evidence.interpretation, limitation: evidence.limitation, assessment: evidence.assessment, textVersionId: evidence.textVersionId, progressRevision: evidence.progressRevision, operationId: evidence.operationId, createdAt: iso(evidence.createdAt), updatedAt: iso(evidence.updatedAt) })),
      })),
    },
    limitations: [
      'A exportação contém somente o projeto autenticado solicitado.',
      'Não inclui segredos, tokens, credenciais ou dados administrativos internos.',
      'Não implementa importação nem altera dados persistidos.',
    ],
  }
}

export async function exportOwnedProjectData(projectId: string, profileId: string) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, profileId, type: ProjectType.resumo_academico },
    include: exportInclude,
  })
  return project ? toExport(project) : undefined
}

export interface DeletionRequestView {
  id: string
  projectId: string
  scope: string
  status: PrivacyDeletionRequestStatus
  requestedAt: string
  reviewedAt: string | null
  completedAt: string | null
}

function toDeletionRequestView(request: { id: string; projectId: string; scope: string; status: PrivacyDeletionRequestStatus; requestedAt: Date; reviewedAt: Date | null; completedAt: Date | null }): DeletionRequestView {
  return { id: request.id, projectId: request.projectId, scope: request.scope, status: request.status, requestedAt: request.requestedAt.toISOString(), reviewedAt: iso(request.reviewedAt), completedAt: iso(request.completedAt) }
}

export async function requestOwnedProjectDeletion(projectId: string, profileId: string, confirmed: boolean): Promise<DeletionRequestView | undefined> {
  if (!confirmed) throw new Error('CONFIRMATION_REQUIRED')
  return prisma.$transaction(async (transaction) => {
    const project = await transaction.project.findFirst({ where: { id: projectId, profileId, type: ProjectType.resumo_academico }, select: { id: true } })
    if (!project) return undefined

    const existing = await transaction.privacyDeletionRequest.findUnique({ where: { projectId_profileId: { projectId, profileId } } })
    if (existing?.status === PrivacyDeletionRequestStatus.concluido) return toDeletionRequestView(existing)
    const request = existing
      ? await transaction.privacyDeletionRequest.update({ where: { id: existing.id }, data: { status: PrivacyDeletionRequestStatus.pendente, requestedAt: new Date(), reviewedAt: null, completedAt: null } })
      : await transaction.privacyDeletionRequest.create({ data: { projectId, profileId, scope: 'project' } })
    return toDeletionRequestView(request)
  })
}

export async function getOwnedProjectDeletionRequest(projectId: string, profileId: string): Promise<DeletionRequestView | undefined> {
  const request = await prisma.privacyDeletionRequest.findFirst({ where: { projectId, profileId } })
  return request ? toDeletionRequestView(request) : undefined
}
