import { Prisma, ProjectType } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../lib/prisma'

export const BIBLIOGRAPHIC_CONTEXT_MAX_ITEMS = 100

const contextReferenceSelect = {
  id: true,
  doi: true,
  title: true,
  source: true,
  identityVerification: true,
  relevanceAssessment: true,
  evidenceAssessment: true,
  retrievedAt: true,
  note: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ResumoAcademicoBibliographicReferenceSelect

const contextClaimSelect = {
  id: true,
  referenceId: true,
  claim: true,
  note: true,
  assessmentState: true,
  section: true,
  textVersionId: true,
  progressRevision: true,
  createdAt: true,
  updatedAt: true,
  reference: { select: { title: true, doi: true } },
} satisfies Prisma.ResumoAcademicoBibliographicClaimSelect

const contextEvidenceSelect = {
  id: true,
  projectId: true,
  profileId: true,
  referenceId: true,
  claimId: true,
  publicationSection: true,
  location: true,
  paraphrase: true,
  excerpt: true,
  interpretation: true,
  limitation: true,
  assessment: true,
  textVersionId: true,
  progressRevision: true,
  createdAt: true,
  updatedAt: true,
  reference: { select: { title: true, doi: true } },
  claim: { select: { claim: true } },
} satisfies Prisma.ResumoAcademicoBibliographicEvidenceSelect

type ContextReference = Prisma.ResumoAcademicoBibliographicReferenceGetPayload<{ select: typeof contextReferenceSelect }>
type ContextClaim = Prisma.ResumoAcademicoBibliographicClaimGetPayload<{ select: typeof contextClaimSelect }>
type ContextEvidence = Prisma.ResumoAcademicoBibliographicEvidenceGetPayload<{ select: typeof contextEvidenceSelect }>

export interface ResumoAcademicoBibliographicContextReference {
  id: string
  doi: string | null
  title: string | null
  source: string
  verification: {
    identity: string
    relevance: string
    evidence: string
  }
  retrievedAt: Date
  note: string | null
  createdAt: Date
  updatedAt: Date
  claimCount: number
}

export interface ResumoAcademicoBibliographicContextClaim {
  id: string
  referenceId: string
  referenceTitle: string | null
  referenceDoi: string | null
  claim: string
  note: string | null
  assessmentState: string
  section: string | null
  textVersionId: string | null
  progressRevision: number
  stale: boolean
  createdAt: Date
  updatedAt: Date
}

export interface ResumoAcademicoBibliographicContextEvidence {
  id: string
  projectId: string
  profileId: string
  referenceId: string
  claimId: string
  referenceTitle: string | null
  referenceDoi: string | null
  claim: string
  publicationSection: string | null
  location: string | null
  paraphrase: string
  excerpt: string | null
  interpretation: string
  limitation: string | null
  assessment: string
  textVersionId: string | null
  progressRevision: number
  stale: boolean
  createdAt: Date
  updatedAt: Date
}

export interface ResumoAcademicoBibliographicContext {
  projectId: string
  revision: number
  references: ResumoAcademicoBibliographicContextReference[]
  claims: ResumoAcademicoBibliographicContextClaim[]
  evidences: ResumoAcademicoBibliographicContextEvidence[]
  summary: {
    referenceCount: number
    claimCount: number
    pendingAssessmentCount: number
    unconfirmedSupportCount: number
    staleClaimCount: number
    unlinkedReferenceCount: number
    evidenceCount: number
    evidenceInAnalysisCount: number
    possibleSupportCount: number
    possibleCounterpointCount: number
    inconclusiveCount: number
    staleEvidenceCount: number
  }
  limitations: string[]
}

function toReference(reference: ContextReference, claimCount: number): ResumoAcademicoBibliographicContextReference {
  return {
    id: reference.id,
    doi: reference.doi,
    title: reference.title,
    source: reference.source,
    verification: {
      identity: reference.identityVerification,
      relevance: reference.relevanceAssessment,
      evidence: reference.evidenceAssessment,
    },
    retrievedAt: reference.retrievedAt,
    note: reference.note,
    createdAt: reference.createdAt,
    updatedAt: reference.updatedAt,
    claimCount,
  }
}

function toClaim(claim: ContextClaim, currentRevision: number): ResumoAcademicoBibliographicContextClaim {
  return {
    id: claim.id,
    referenceId: claim.referenceId,
    referenceTitle: claim.reference.title,
    referenceDoi: claim.reference.doi,
    claim: claim.claim,
    note: claim.note,
    assessmentState: claim.assessmentState,
    section: claim.section,
    textVersionId: claim.textVersionId,
    progressRevision: claim.progressRevision,
    stale: claim.progressRevision < currentRevision,
    createdAt: claim.createdAt,
    updatedAt: claim.updatedAt,
  }
}

function toEvidence(evidence: ContextEvidence, currentRevision: number): ResumoAcademicoBibliographicContextEvidence {
  return {
    id: evidence.id,
    projectId: evidence.projectId,
    profileId: evidence.profileId,
    referenceId: evidence.referenceId,
    claimId: evidence.claimId,
    referenceTitle: evidence.reference.title,
    referenceDoi: evidence.reference.doi,
    claim: evidence.claim.claim,
    publicationSection: evidence.publicationSection,
    location: evidence.location,
    paraphrase: evidence.paraphrase,
    excerpt: evidence.excerpt,
    interpretation: evidence.interpretation,
    limitation: evidence.limitation,
    assessment: evidence.assessment,
    textVersionId: evidence.textVersionId,
    progressRevision: evidence.progressRevision,
    stale: evidence.progressRevision < currentRevision,
    createdAt: evidence.createdAt,
    updatedAt: evidence.updatedAt,
  }
}

export async function getOwnedResumoAcademicoBibliographicContext(
  projectId: string,
  profileId: string,
): Promise<ResumoAcademicoBibliographicContext | undefined> {
  const project = await prisma.project.findFirst({
    where: { id: projectId, profileId, type: ProjectType.resumo_academico },
    select: { id: true },
  })
  if (!project) return undefined

  const [progress, references, claims, evidences] = await Promise.all([
    prisma.resumoAcademicoProgress.findUnique({ where: { projectId: project.id }, select: { revision: true } }),
    prisma.resumoAcademicoBibliographicReference.findMany({
      where: { projectId: project.id, profileId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: BIBLIOGRAPHIC_CONTEXT_MAX_ITEMS,
      select: contextReferenceSelect,
    }),
    prisma.resumoAcademicoBibliographicClaim.findMany({
      where: { projectId: project.id, profileId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: BIBLIOGRAPHIC_CONTEXT_MAX_ITEMS,
      select: contextClaimSelect,
    }),
    prisma.resumoAcademicoBibliographicEvidence.findMany({
      where: { projectId: project.id, profileId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: BIBLIOGRAPHIC_CONTEXT_MAX_ITEMS,
      select: contextEvidenceSelect,
    }),
  ])
  const revision = progress?.revision ?? 0
  const claimCounts = new Map<string, number>()
  for (const claim of claims) claimCounts.set(claim.referenceId, (claimCounts.get(claim.referenceId) ?? 0) + 1)
  const contextClaims = claims.map((claim) => toClaim(claim, revision))
  const pendingAssessmentCount = contextClaims.filter((claim) => ['fonte_localizada', 'pertinencia_em_avaliacao'].includes(claim.assessmentState)).length
  const unconfirmedSupportCount = contextClaims.filter((claim) => claim.assessmentState === 'sustentacao_nao_confirmada').length
  const staleClaimCount = contextClaims.filter((claim) => claim.stale).length
  const contextEvidences = evidences.map((evidence) => toEvidence(evidence, revision))

  return {
    projectId: project.id,
    revision,
    references: references.map((reference) => toReference(reference, claimCounts.get(reference.id) ?? 0)),
    claims: contextClaims,
    evidences: contextEvidences,
    summary: {
      referenceCount: references.length,
      claimCount: contextClaims.length,
      pendingAssessmentCount,
      unconfirmedSupportCount,
      staleClaimCount,
      unlinkedReferenceCount: references.filter((reference) => !claimCounts.has(reference.id)).length,
      evidenceCount: contextEvidences.length,
      evidenceInAnalysisCount: contextEvidences.filter((evidence) => evidence.assessment === 'em_analise').length,
      possibleSupportCount: contextEvidences.filter((evidence) => evidence.assessment === 'possivel_apoio').length,
      possibleCounterpointCount: contextEvidences.filter((evidence) => evidence.assessment === 'possivel_contraponto').length,
      inconclusiveCount: contextEvidences.filter((evidence) => evidence.assessment === 'inconclusiva').length,
      staleEvidenceCount: contextEvidences.filter((evidence) => evidence.stale).length,
    },
    limitations: [
      'Metadados bibliográficos identificam a publicação, mas não comprovam a sustentação da afirmação.',
      'As relações e notas são declarações do pesquisador e permanecem sujeitas a reavaliação.',
      'O contexto é somente leitura e não é enviado automaticamente a provedores de IA.',
    ],
  }
}
