-- F26: matriz de evidências declaradas pelo pesquisador.
-- Migration aditiva; não altera progresso, histórico ou diagnósticos existentes.
CREATE TYPE "ResumoAcademicoBibliographicEvidenceAssessment" AS ENUM (
    'em_analise',
    'possivel_apoio',
    'possivel_contraponto',
    'inconclusiva'
);

CREATE TABLE "resumo_academico_bibliographic_evidences" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "profile_id" UUID NOT NULL,
    "reference_id" TEXT NOT NULL,
    "claim_id" TEXT NOT NULL,
    "publication_section" VARCHAR(160),
    "location" VARCHAR(160),
    "paraphrase" TEXT NOT NULL,
    "excerpt" TEXT,
    "interpretation" TEXT NOT NULL,
    "limitation" TEXT,
    "assessment" "ResumoAcademicoBibliographicEvidenceAssessment" NOT NULL DEFAULT 'em_analise',
    "text_version_id" TEXT,
    "progress_revision" INTEGER NOT NULL,
    "operation_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "resumo_academico_bibliographic_evidences_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "resumo_academico_bibliographic_evidences_operation_id_key"
ON "resumo_academico_bibliographic_evidences"("operation_id");

CREATE INDEX "resumo_academico_bibliographic_evidences_project_created_idx"
ON "resumo_academico_bibliographic_evidences"("project_id", "created_at");

CREATE INDEX "resumo_academico_bibliographic_evidences_project_claim_idx"
ON "resumo_academico_bibliographic_evidences"("project_id", "claim_id");

CREATE INDEX "resumo_academico_bibliographic_evidences_project_reference_idx"
ON "resumo_academico_bibliographic_evidences"("project_id", "reference_id");

CREATE INDEX "resumo_academico_bibliographic_evidences_profile_id_idx"
ON "resumo_academico_bibliographic_evidences"("profile_id");

ALTER TABLE "resumo_academico_bibliographic_evidences"
ADD CONSTRAINT "resumo_academico_bibliographic_evidences_project_id_fkey"
FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "resumo_academico_bibliographic_evidences"
ADD CONSTRAINT "resumo_academico_bibliographic_evidences_profile_id_fkey"
FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "resumo_academico_bibliographic_evidences"
ADD CONSTRAINT "resumo_academico_bibliographic_evidences_reference_id_fkey"
FOREIGN KEY ("reference_id") REFERENCES "resumo_academico_bibliographic_references"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "resumo_academico_bibliographic_evidences"
ADD CONSTRAINT "resumo_academico_bibliographic_evidences_claim_id_fkey"
FOREIGN KEY ("claim_id") REFERENCES "resumo_academico_bibliographic_claims"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "resumo_academico_bibliographic_evidences"
ADD CONSTRAINT "resumo_academico_bibliographic_evidences_text_version_id_fkey"
FOREIGN KEY ("text_version_id") REFERENCES "resumo_academico_text_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
