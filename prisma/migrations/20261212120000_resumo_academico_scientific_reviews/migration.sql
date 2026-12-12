CREATE TYPE "ResumoAcademicoScientificReviewDecision" AS ENUM ('pendente', 'aceito', 'rejeitado');

CREATE TABLE "resumo_academico_scientific_reviews" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "profile_id" UUID NOT NULL,
    "diagnosis_id" TEXT NOT NULL,
    "analyzed_revision" INTEGER NOT NULL,
    "finding_index" INTEGER NOT NULL,
    "scope_key" TEXT NOT NULL,
    "section" "ResumoAcademicoSection",
    "anchor_text" VARCHAR(500),
    "observation" TEXT NOT NULL,
    "rationale" TEXT NOT NULL,
    "suggestion" TEXT,
    "decision" "ResumoAcademicoScientificReviewDecision" NOT NULL DEFAULT 'pendente',
    "decision_note" TEXT,
    "creation_operation_id" TEXT NOT NULL,
    "decision_operation_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "decided_at" TIMESTAMP(3),

    CONSTRAINT "resumo_academico_scientific_reviews_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "resumo_academico_scientific_reviews_decision_operation_id_key"
ON "resumo_academico_scientific_reviews"("decision_operation_id");

CREATE UNIQUE INDEX "resumo_academico_scientific_reviews_creation_operation_id_key"
ON "resumo_academico_scientific_reviews"("creation_operation_id");

CREATE INDEX "resumo_academico_scientific_reviews_project_revision_idx"
ON "resumo_academico_scientific_reviews"("project_id", "analyzed_revision");

CREATE INDEX "resumo_academico_scientific_reviews_project_diagnosis_idx"
ON "resumo_academico_scientific_reviews"("project_id", "diagnosis_id");

ALTER TABLE "resumo_academico_scientific_reviews"
ADD CONSTRAINT "resumo_academico_scientific_reviews_project_id_fkey"
FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "resumo_academico_scientific_reviews"
ADD CONSTRAINT "resumo_academico_scientific_reviews_profile_id_fkey"
FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "resumo_academico_scientific_reviews"
ADD CONSTRAINT "resumo_academico_scientific_reviews_diagnosis_id_fkey"
FOREIGN KEY ("diagnosis_id") REFERENCES "resumo_academico_scientific_diagnoses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
