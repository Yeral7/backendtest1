/*
  Warnings:

  - You are about to drop the column `author_id` on the `project_notes` table. All the data in the column will be lost.
  - You are about to drop the column `type` on the `project_notes` table. All the data in the column will be lost.
  - You are about to drop the column `created_at` on the `users` table. All the data in the column will be lost.
  - Added the required column `user_id` to the `project_notes` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."project_notes" DROP CONSTRAINT "project_notes_author_id_fkey";

-- DropIndex
DROP INDEX "public"."project_notes_author_id_idx";

-- AlterTable
ALTER TABLE "public"."project_notes" DROP COLUMN "author_id",
DROP COLUMN "type",
ADD COLUMN     "note_type" "public"."NoteType" NOT NULL DEFAULT 'GENERAL',
ADD COLUMN     "user_id" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "public"."users" DROP COLUMN "created_at";

-- CreateIndex
CREATE INDEX "project_notes_user_id_idx" ON "public"."project_notes"("user_id");

-- AddForeignKey
ALTER TABLE "public"."project_notes" ADD CONSTRAINT "project_notes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
