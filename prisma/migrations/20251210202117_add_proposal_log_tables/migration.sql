/*
  Warnings:

  - You are about to drop the column `contacts` on the `builders` table. All the data in the column will be lost.
  - You are about to drop the column `created_at` on the `builders` table. All the data in the column will be lost.
  - You are about to drop the column `updated_at` on the `builders` table. All the data in the column will be lost.
  - You are about to drop the column `created_at` on the `projects` table. All the data in the column will be lost.
  - You are about to drop the column `deleted_at` on the `projects` table. All the data in the column will be lost.
  - You are about to drop the column `updated_at` on the `projects` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."builders" DROP COLUMN "contacts",
DROP COLUMN "created_at",
DROP COLUMN "updated_at";

-- AlterTable
ALTER TABLE "public"."projects" DROP COLUMN "created_at",
DROP COLUMN "deleted_at",
DROP COLUMN "updated_at",
ADD COLUMN     "due_date" DATE,
ADD COLUMN     "estimator_id" INTEGER,
ADD COLUMN     "estimator_user_id" INTEGER,
ADD COLUMN     "follow_up_date" DATE,
ADD COLUMN     "location_id" INTEGER,
ADD COLUMN     "lost_reason" TEXT,
ADD COLUMN     "lost_reason_by_user_id" INTEGER,
ADD COLUMN     "priority" TEXT,
ADD COLUMN     "priority_id" INTEGER,
ADD COLUMN     "project_manager_id" INTEGER,
ADD COLUMN     "reference_project_id" INTEGER,
ADD COLUMN     "status_id" INTEGER,
ADD COLUMN     "submission_date" DATE;

-- AlterTable
ALTER TABLE "public"."users" ALTER COLUMN "email" DROP NOT NULL;

-- CreateTable
CREATE TABLE "public"."builder_contacts" (
    "id" SERIAL NOT NULL,
    "builder_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "title" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "phone_numbers" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "builder_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."contact_phones" (
    "id" SERIAL NOT NULL,
    "contact_id" INTEGER NOT NULL,
    "phone_number" TEXT NOT NULL,
    "phone_type" TEXT NOT NULL DEFAULT 'Mobile',
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contact_phones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."statuses" (
    "id" SERIAL NOT NULL,
    "label" TEXT NOT NULL,

    CONSTRAINT "statuses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."estimators" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "user_id" INTEGER,

    CONSTRAINT "estimators_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."locations" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."priorities" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "color" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "priorities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."project_contacts" (
    "id" SERIAL NOT NULL,
    "project_id" INTEGER,
    "name" TEXT NOT NULL,
    "title" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "created_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "project_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."project_drawings" (
    "id" SERIAL NOT NULL,
    "project_id" INTEGER,
    "title" TEXT,
    "url" TEXT,
    "created_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "project_drawings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."positions" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "positions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."user_positions" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "position_id" INTEGER NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_positions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."audit_log" (
    "id" SERIAL NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "page" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "builder_contacts_builder_id_idx" ON "public"."builder_contacts"("builder_id");

-- CreateIndex
CREATE INDEX "contact_phones_contact_id_idx" ON "public"."contact_phones"("contact_id");

-- CreateIndex
CREATE UNIQUE INDEX "estimators_user_id_key" ON "public"."estimators"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "priorities_name_key" ON "public"."priorities"("name");

-- CreateIndex
CREATE INDEX "project_contacts_project_id_idx" ON "public"."project_contacts"("project_id");

-- CreateIndex
CREATE INDEX "project_drawings_project_id_idx" ON "public"."project_drawings"("project_id");

-- CreateIndex
CREATE UNIQUE INDEX "positions_name_key" ON "public"."positions"("name");

-- CreateIndex
CREATE INDEX "user_positions_user_id_idx" ON "public"."user_positions"("user_id");

-- CreateIndex
CREATE INDEX "user_positions_position_id_idx" ON "public"."user_positions"("position_id");

-- CreateIndex
CREATE INDEX "projects_status_id_idx" ON "public"."projects"("status_id");

-- CreateIndex
CREATE INDEX "projects_estimator_id_idx" ON "public"."projects"("estimator_id");

-- CreateIndex
CREATE INDEX "projects_location_id_idx" ON "public"."projects"("location_id");

-- CreateIndex
CREATE INDEX "projects_priority_id_idx" ON "public"."projects"("priority_id");

-- AddForeignKey
ALTER TABLE "public"."projects" ADD CONSTRAINT "projects_estimator_id_fkey" FOREIGN KEY ("estimator_id") REFERENCES "public"."estimators"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."projects" ADD CONSTRAINT "projects_estimator_user_id_fkey" FOREIGN KEY ("estimator_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."projects" ADD CONSTRAINT "projects_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "public"."statuses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."projects" ADD CONSTRAINT "projects_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."projects" ADD CONSTRAINT "projects_priority_id_fkey" FOREIGN KEY ("priority_id") REFERENCES "public"."priorities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."projects" ADD CONSTRAINT "projects_project_manager_id_fkey" FOREIGN KEY ("project_manager_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."projects" ADD CONSTRAINT "projects_lost_reason_by_user_id_fkey" FOREIGN KEY ("lost_reason_by_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."builder_contacts" ADD CONSTRAINT "builder_contacts_builder_id_fkey" FOREIGN KEY ("builder_id") REFERENCES "public"."builders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."contact_phones" ADD CONSTRAINT "contact_phones_contact_id_fkey" FOREIGN KEY ("contact_id") REFERENCES "public"."builder_contacts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."estimators" ADD CONSTRAINT "estimators_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_contacts" ADD CONSTRAINT "project_contacts_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_drawings" ADD CONSTRAINT "project_drawings_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_positions" ADD CONSTRAINT "user_positions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_positions" ADD CONSTRAINT "user_positions_position_id_fkey" FOREIGN KEY ("position_id") REFERENCES "public"."positions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
