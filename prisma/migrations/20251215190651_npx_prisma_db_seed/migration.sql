-- CreateEnum
CREATE TYPE "public"."EquipmentRequestType" AS ENUM ('ASSIGNMENT', 'MOVEMENT');

-- CreateEnum
CREATE TYPE "public"."EquipmentRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');

-- CreateTable
CREATE TABLE "public"."equipment_requests" (
    "id" SERIAL NOT NULL,
    "type" "public"."EquipmentRequestType" NOT NULL DEFAULT 'ASSIGNMENT',
    "status" "public"."EquipmentRequestStatus" NOT NULL DEFAULT 'PENDING',
    "project_id" INTEGER NOT NULL,
    "requested_type" "public"."EquipmentType",
    "equipment_id" INTEGER,
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3),
    "from_project_id" INTEGER,
    "to_project_id" INTEGER,
    "notes" TEXT,
    "requested_by" INTEGER NOT NULL,
    "decided_by" INTEGER,
    "decided_at" TIMESTAMP(3),
    "decision_note" TEXT,
    "assignment_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "equipment_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."equipment_movements" (
    "id" SERIAL NOT NULL,
    "equipment_id" INTEGER NOT NULL,
    "start_date" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,
    "from_project_id" INTEGER,
    "to_project_id" INTEGER,
    "request_id" INTEGER,
    "created_by" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "equipment_movements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "equipment_requests_status_idx" ON "public"."equipment_requests"("status");

-- CreateIndex
CREATE INDEX "equipment_requests_type_idx" ON "public"."equipment_requests"("type");

-- CreateIndex
CREATE INDEX "equipment_requests_project_id_idx" ON "public"."equipment_requests"("project_id");

-- CreateIndex
CREATE INDEX "equipment_requests_equipment_id_idx" ON "public"."equipment_requests"("equipment_id");

-- CreateIndex
CREATE UNIQUE INDEX "equipment_movements_request_id_key" ON "public"."equipment_movements"("request_id");

-- CreateIndex
CREATE INDEX "equipment_movements_equipment_id_start_date_idx" ON "public"."equipment_movements"("equipment_id", "start_date");

-- AddForeignKey
ALTER TABLE "public"."equipment_requests" ADD CONSTRAINT "equipment_requests_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."equipment_requests" ADD CONSTRAINT "equipment_requests_equipment_id_fkey" FOREIGN KEY ("equipment_id") REFERENCES "public"."equipment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."equipment_requests" ADD CONSTRAINT "equipment_requests_from_project_id_fkey" FOREIGN KEY ("from_project_id") REFERENCES "public"."projects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."equipment_requests" ADD CONSTRAINT "equipment_requests_to_project_id_fkey" FOREIGN KEY ("to_project_id") REFERENCES "public"."projects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."equipment_requests" ADD CONSTRAINT "equipment_requests_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."equipment_requests" ADD CONSTRAINT "equipment_requests_decided_by_fkey" FOREIGN KEY ("decided_by") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."equipment_requests" ADD CONSTRAINT "equipment_requests_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "public"."equipment_assignments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."equipment_movements" ADD CONSTRAINT "equipment_movements_equipment_id_fkey" FOREIGN KEY ("equipment_id") REFERENCES "public"."equipment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."equipment_movements" ADD CONSTRAINT "equipment_movements_from_project_id_fkey" FOREIGN KEY ("from_project_id") REFERENCES "public"."projects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."equipment_movements" ADD CONSTRAINT "equipment_movements_to_project_id_fkey" FOREIGN KEY ("to_project_id") REFERENCES "public"."projects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."equipment_movements" ADD CONSTRAINT "equipment_movements_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "public"."equipment_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."equipment_movements" ADD CONSTRAINT "equipment_movements_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
