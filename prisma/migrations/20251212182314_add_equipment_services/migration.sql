/*
  Warnings:

  - You are about to drop the column `image_url` on the `equipment` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "public"."EquipmentServiceType" AS ENUM ('ROUTINE', 'INSPECTION', 'REPAIR');

-- CreateEnum
CREATE TYPE "public"."EquipmentServiceStatus" AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELED');

-- AlterTable
ALTER TABLE "public"."equipment" DROP COLUMN "image_url";

-- CreateTable
CREATE TABLE "public"."equipment_services" (
    "id" SERIAL NOT NULL,
    "equipment_id" INTEGER NOT NULL,
    "type" "public"."EquipmentServiceType" NOT NULL,
    "status" "public"."EquipmentServiceStatus" NOT NULL DEFAULT 'SCHEDULED',
    "scheduled_start" TIMESTAMP(3) NOT NULL,
    "scheduled_end" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "equipment_services_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "equipment_services_equipment_id_scheduled_start_idx" ON "public"."equipment_services"("equipment_id", "scheduled_start");

-- AddForeignKey
ALTER TABLE "public"."equipment_services" ADD CONSTRAINT "equipment_services_equipment_id_fkey" FOREIGN KEY ("equipment_id") REFERENCES "public"."equipment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
