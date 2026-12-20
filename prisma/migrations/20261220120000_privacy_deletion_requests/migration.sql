-- CreateEnum
CREATE TYPE "PrivacyDeletionRequestStatus" AS ENUM ('pendente', 'em_analise', 'aprovado', 'rejeitado', 'concluido', 'cancelado');

-- CreateTable
CREATE TABLE "privacy_deletion_requests" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "profile_id" UUID NOT NULL,
    "scope" VARCHAR(40) NOT NULL DEFAULT 'project',
    "status" "PrivacyDeletionRequestStatus" NOT NULL DEFAULT 'pendente',
    "requested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "privacy_deletion_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "privacy_deletion_requests_project_id_profile_id_key" ON "privacy_deletion_requests"("project_id", "profile_id");

-- CreateIndex
CREATE INDEX "privacy_deletion_requests_profile_id_status_idx" ON "privacy_deletion_requests"("profile_id", "status");

-- AddForeignKey
ALTER TABLE "privacy_deletion_requests" ADD CONSTRAINT "privacy_deletion_requests_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "privacy_deletion_requests" ADD CONSTRAINT "privacy_deletion_requests_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
