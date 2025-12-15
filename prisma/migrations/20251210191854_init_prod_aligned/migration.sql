-- CreateEnum
CREATE TYPE "public"."LifecycleStage" AS ENUM ('estimation', 'awarded', 'ongoing', 'completed', 'lost');

-- CreateEnum
CREATE TYPE "public"."ProjectType" AS ENUM ('PRIMED', 'COLORPLUS');

-- CreateEnum
CREATE TYPE "public"."EquipmentType" AS ENUM ('TRUCK', 'MANLIFT', 'FORKLIFT', 'VAN');

-- CreateEnum
CREATE TYPE "public"."EquipmentStatus" AS ENUM ('AVAILABLE', 'IN_SERVICE', 'MAINTENANCE');

-- CreateEnum
CREATE TYPE "public"."OrderStatus" AS ENUM ('ORDERED', 'SHIPPED', 'DELIVERED', 'PARTIAL');

-- CreateEnum
CREATE TYPE "public"."NoteType" AS ENUM ('GENERAL', 'ISSUE', 'SAFETY', 'DELAY');

-- CreateEnum
CREATE TYPE "public"."FileCategory" AS ENUM ('FULL_MATERIAL_LIST', 'DRAWINGS_LINK', 'SUBMITTALS', 'SCOPE_OF_WORK_CONTRACT', 'JOB_SHEETS', 'CHANGE_ORDERS', 'SCO');

-- CreateTable
CREATE TABLE "public"."users" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" TEXT DEFAULT 'viewer',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."roles" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."role_user" (
    "role_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "role_user_pkey" PRIMARY KEY ("role_id","user_id")
);

-- CreateTable
CREATE TABLE "public"."files" (
    "id" SERIAL NOT NULL,
    "owner_id" INTEGER NOT NULL,
    "path" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "extension" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "type" TEXT,
    "fileable_id" BIGINT,
    "fileable_type" BIGINT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."product_types" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "product_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."product_specs" (
    "id" SERIAL NOT NULL,
    "type_id" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "uom" TEXT NOT NULL,
    "piece_length_in" INTEGER,
    "pieces_per_lf" DECIMAL(12,3),
    "area_per_piece_sf" DECIMAL(12,3),
    "pieces_per_sq" DECIMAL(12,3),
    "pieces_per_each" DECIMAL(12,3),
    "waste_pct_default" DECIMAL(5,2),
    "pack_size" INTEGER,
    "allow_cutting" BOOLEAN NOT NULL DEFAULT true,
    "min_offcut_in" INTEGER,
    "attrs" JSONB,

    CONSTRAINT "product_specs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."product_variants" (
    "id" SERIAL NOT NULL,
    "spec_id" INTEGER NOT NULL,
    "finish" TEXT,
    "color" TEXT,
    "label" TEXT,

    CONSTRAINT "product_variants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."product_uses" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "product_uses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."products" (
    "id" SERIAL NOT NULL,
    "uom" TEXT,
    "name" TEXT NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    "type_id" INTEGER,
    "spec_id" INTEGER,
    "variant_id" INTEGER,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."applications" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "description" TEXT,
    "application_type" BIGINT NOT NULL,

    CONSTRAINT "applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."application_product" (
    "id" SERIAL NOT NULL,
    "application_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "product_use_id" INTEGER,
    "qty_per_unit" DECIMAL(12,3) NOT NULL DEFAULT 1,
    "display_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "application_product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."projects" (
    "id" SERIAL NOT NULL,
    "project_name" TEXT NOT NULL,
    "description" TEXT,
    "percent_complete" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "created_by" INTEGER,
    "user_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    "exact_address" TEXT,
    "lifecycle_stage" "public"."LifecycleStage" NOT NULL DEFAULT 'estimation',
    "project_type" "public"."ProjectType",
    "planned_start_date" TIMESTAMP(3),
    "planned_end_date" TIMESTAMP(3),
    "crew_size" INTEGER,
    "squares" DOUBLE PRECISION,
    "contract_value" DECIMAL(12,2),
    "builder_id" INTEGER,
    "coordinator_id" INTEGER,
    "field_manager_id" INTEGER,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."project_users" (
    "id" SERIAL NOT NULL,
    "project_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,

    CONSTRAINT "project_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."project_products" (
    "project_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "qty" DECIMAL(12,3) NOT NULL,
    "unit" TEXT,
    "notes" TEXT,

    CONSTRAINT "project_products_pkey" PRIMARY KEY ("project_id","product_id")
);

-- CreateTable
CREATE TABLE "public"."project_applications" (
    "project_id" INTEGER NOT NULL,
    "application_id" INTEGER NOT NULL,
    "qty" DECIMAL(12,3) NOT NULL,
    "unit" TEXT,
    "notes" TEXT,

    CONSTRAINT "project_applications_pkey" PRIMARY KEY ("project_id","application_id")
);

-- CreateTable
CREATE TABLE "public"."buildings" (
    "id" SERIAL NOT NULL,
    "project_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "buildings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."elevations" (
    "id" SERIAL NOT NULL,
    "building_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "elevations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."building_assignments" (
    "id" SERIAL NOT NULL,
    "building_id" INTEGER NOT NULL,
    "subcontractor_id" INTEGER NOT NULL,

    CONSTRAINT "building_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."elevation_progress" (
    "id" SERIAL NOT NULL,
    "project_id" INTEGER NOT NULL,
    "building_id" INTEGER NOT NULL,
    "elevation_id" INTEGER,
    "submitted_by" INTEGER,
    "date" DATE NOT NULL DEFAULT CURRENT_DATE,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reviewed_by" INTEGER,
    "reviewed_at" TIMESTAMP(3),
    "review_notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "elevation_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."elevation_progress_items" (
    "id" SERIAL NOT NULL,
    "elevation_progress_t_id" INTEGER NOT NULL,
    "application_id" INTEGER,
    "product_id" INTEGER,
    "quantity" DECIMAL(12,3) NOT NULL,
    "unit" TEXT,

    CONSTRAINT "elevation_progress_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."elevation_progress_reviews" (
    "id" SERIAL NOT NULL,
    "elevation_id" INTEGER NOT NULL,
    "week_start" DATE NOT NULL,
    "percent_complete" DECIMAL(5,2) NOT NULL,
    "decided_by" INTEGER NOT NULL,
    "decided_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,

    CONSTRAINT "elevation_progress_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."builders" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "contacts" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "builders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."project_files" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "category" "public"."FileCategory" NOT NULL,
    "size" TEXT,
    "fileType" TEXT,
    "project_id" INTEGER NOT NULL,
    "uploaded_by" INTEGER,
    "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "project_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."equipment" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "serial_code" TEXT,
    "type" "public"."EquipmentType" NOT NULL,
    "status" "public"."EquipmentStatus" NOT NULL DEFAULT 'AVAILABLE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "equipment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."equipment_assignments" (
    "id" SERIAL NOT NULL,
    "project_id" INTEGER NOT NULL,
    "equipment_id" INTEGER NOT NULL,
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "equipment_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."orders" (
    "id" SERIAL NOT NULL,
    "supplier_name" TEXT NOT NULL,
    "tracking_number" TEXT,
    "status" "public"."OrderStatus" NOT NULL DEFAULT 'ORDERED',
    "history_log" JSONB,
    "project_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."project_notes" (
    "id" SERIAL NOT NULL,
    "content" TEXT NOT NULL,
    "type" "public"."NoteType" NOT NULL DEFAULT 'GENERAL',
    "image_urls" TEXT[],
    "project_id" INTEGER NOT NULL,
    "author_id" INTEGER NOT NULL,
    "note_type_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "project_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."note_categories" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "note_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."note_type_configs" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "category_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "note_type_configs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "public"."users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "roles_name_key" ON "public"."roles"("name");

-- CreateIndex
CREATE INDEX "idx_files_owner_id" ON "public"."files"("owner_id");

-- CreateIndex
CREATE INDEX "idx_files_deleted_at" ON "public"."files"("deleted_at");

-- CreateIndex
CREATE UNIQUE INDEX "product_types_name_key" ON "public"."product_types"("name");

-- CreateIndex
CREATE INDEX "product_specs_type_id_idx" ON "public"."product_specs"("type_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_specs_type_id_label_unique" ON "public"."product_specs"("type_id", "label");

-- CreateIndex
CREATE INDEX "product_variants_spec_id_idx" ON "public"."product_variants"("spec_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_variants_spec_finish_color_unique" ON "public"."product_variants"("spec_id", "finish", "color");

-- CreateIndex
CREATE UNIQUE INDEX "product_uses_name_key" ON "public"."product_uses"("name");

-- CreateIndex
CREATE INDEX "products_spec_id_idx" ON "public"."products"("spec_id");

-- CreateIndex
CREATE INDEX "products_variant_id_idx" ON "public"."products"("variant_id");

-- CreateIndex
CREATE UNIQUE INDEX "products_type_spec_variant_unique" ON "public"."products"("type_id", "spec_id", "variant_id");

-- CreateIndex
CREATE UNIQUE INDEX "applications_name_key" ON "public"."applications"("name");

-- CreateIndex
CREATE UNIQUE INDEX "applications_code_key" ON "public"."applications"("code");

-- CreateIndex
CREATE INDEX "application_product_product_id_idx" ON "public"."application_product"("product_id");

-- CreateIndex
CREATE UNIQUE INDEX "application_product_app_use_unique" ON "public"."application_product"("application_id", "product_use_id");

-- CreateIndex
CREATE INDEX "projects_lifecycle_stage_idx" ON "public"."projects"("lifecycle_stage");

-- CreateIndex
CREATE INDEX "projects_builder_id_idx" ON "public"."projects"("builder_id");

-- CreateIndex
CREATE INDEX "projects_coordinator_id_idx" ON "public"."projects"("coordinator_id");

-- CreateIndex
CREATE INDEX "projects_field_manager_id_idx" ON "public"."projects"("field_manager_id");

-- CreateIndex
CREATE UNIQUE INDEX "project_users_project_id_user_id_unique" ON "public"."project_users"("project_id", "user_id");

-- CreateIndex
CREATE INDEX "project_products_product_id_idx" ON "public"."project_products"("product_id");

-- CreateIndex
CREATE INDEX "project_applications_application_id_idx" ON "public"."project_applications"("application_id");

-- CreateIndex
CREATE INDEX "buildings_project_id_idx" ON "public"."buildings"("project_id");

-- CreateIndex
CREATE INDEX "elevations_building_id_idx" ON "public"."elevations"("building_id");

-- CreateIndex
CREATE INDEX "building_assignments_building_id_idx" ON "public"."building_assignments"("building_id");

-- CreateIndex
CREATE INDEX "building_assignments_subcontractor_id_idx" ON "public"."building_assignments"("subcontractor_id");

-- CreateIndex
CREATE INDEX "elevation_progress_project_id_idx" ON "public"."elevation_progress"("project_id");

-- CreateIndex
CREATE INDEX "elevation_progress_building_id_idx" ON "public"."elevation_progress"("building_id");

-- CreateIndex
CREATE INDEX "elevation_progress_elevation_id_idx" ON "public"."elevation_progress"("elevation_id");

-- CreateIndex
CREATE INDEX "elevation_progress_submitted_by_idx" ON "public"."elevation_progress"("submitted_by");

-- CreateIndex
CREATE INDEX "elevation_progress_status_idx" ON "public"."elevation_progress"("status");

-- CreateIndex
CREATE INDEX "elevation_progress_reviewed_by_idx" ON "public"."elevation_progress"("reviewed_by");

-- CreateIndex
CREATE INDEX "elevation_progress_items_elevation_progress_t_id_idx" ON "public"."elevation_progress_items"("elevation_progress_t_id");

-- CreateIndex
CREATE INDEX "elevation_progress_items_application_id_idx" ON "public"."elevation_progress_items"("application_id");

-- CreateIndex
CREATE INDEX "elevation_progress_items_product_id_idx" ON "public"."elevation_progress_items"("product_id");

-- CreateIndex
CREATE INDEX "elevation_progress_reviews_decided_by_idx" ON "public"."elevation_progress_reviews"("decided_by");

-- CreateIndex
CREATE UNIQUE INDEX "elevation_progress_reviews_elevation_id_week_start_unique" ON "public"."elevation_progress_reviews"("elevation_id", "week_start");

-- CreateIndex
CREATE INDEX "project_files_project_id_idx" ON "public"."project_files"("project_id");

-- CreateIndex
CREATE INDEX "project_files_uploaded_by_idx" ON "public"."project_files"("uploaded_by");

-- CreateIndex
CREATE INDEX "equipment_assignments_equipment_id_start_date_idx" ON "public"."equipment_assignments"("equipment_id", "start_date");

-- CreateIndex
CREATE INDEX "equipment_assignments_project_id_idx" ON "public"."equipment_assignments"("project_id");

-- CreateIndex
CREATE INDEX "orders_project_id_idx" ON "public"."orders"("project_id");

-- CreateIndex
CREATE INDEX "project_notes_project_id_idx" ON "public"."project_notes"("project_id");

-- CreateIndex
CREATE INDEX "project_notes_author_id_idx" ON "public"."project_notes"("author_id");

-- CreateIndex
CREATE INDEX "project_notes_note_type_id_idx" ON "public"."project_notes"("note_type_id");

-- CreateIndex
CREATE UNIQUE INDEX "note_categories_name_key" ON "public"."note_categories"("name");

-- CreateIndex
CREATE UNIQUE INDEX "note_type_configs_name_key" ON "public"."note_type_configs"("name");

-- CreateIndex
CREATE INDEX "note_type_configs_category_id_idx" ON "public"."note_type_configs"("category_id");

-- AddForeignKey
ALTER TABLE "public"."role_user" ADD CONSTRAINT "role_user_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."role_user" ADD CONSTRAINT "role_user_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."files" ADD CONSTRAINT "files_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."product_specs" ADD CONSTRAINT "product_specs_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "public"."product_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."product_variants" ADD CONSTRAINT "product_variants_spec_id_fkey" FOREIGN KEY ("spec_id") REFERENCES "public"."product_specs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."products" ADD CONSTRAINT "products_spec_id_fkey" FOREIGN KEY ("spec_id") REFERENCES "public"."product_specs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."products" ADD CONSTRAINT "products_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "public"."product_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."products" ADD CONSTRAINT "products_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."application_product" ADD CONSTRAINT "application_product_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."application_product" ADD CONSTRAINT "application_product_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."application_product" ADD CONSTRAINT "application_product_product_use_id_fkey" FOREIGN KEY ("product_use_id") REFERENCES "public"."product_uses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."projects" ADD CONSTRAINT "projects_builder_id_fkey" FOREIGN KEY ("builder_id") REFERENCES "public"."builders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."projects" ADD CONSTRAINT "projects_coordinator_id_fkey" FOREIGN KEY ("coordinator_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."projects" ADD CONSTRAINT "projects_field_manager_id_fkey" FOREIGN KEY ("field_manager_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."projects" ADD CONSTRAINT "projects_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."projects" ADD CONSTRAINT "projects_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_users" ADD CONSTRAINT "project_users_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_users" ADD CONSTRAINT "project_users_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_products" ADD CONSTRAINT "project_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_products" ADD CONSTRAINT "project_products_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_applications" ADD CONSTRAINT "project_applications_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_applications" ADD CONSTRAINT "project_applications_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."buildings" ADD CONSTRAINT "buildings_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevations" ADD CONSTRAINT "elevations_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "public"."buildings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."building_assignments" ADD CONSTRAINT "building_assignments_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "public"."buildings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."building_assignments" ADD CONSTRAINT "building_assignments_subcontractor_id_fkey" FOREIGN KEY ("subcontractor_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevation_progress" ADD CONSTRAINT "elevation_progress_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "public"."buildings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevation_progress" ADD CONSTRAINT "elevation_progress_elevation_id_fkey" FOREIGN KEY ("elevation_id") REFERENCES "public"."elevations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevation_progress" ADD CONSTRAINT "elevation_progress_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevation_progress" ADD CONSTRAINT "elevation_progress_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevation_progress" ADD CONSTRAINT "elevation_progress_submitted_by_fkey" FOREIGN KEY ("submitted_by") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevation_progress_items" ADD CONSTRAINT "elevation_progress_items_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevation_progress_items" ADD CONSTRAINT "elevation_progress_items_elevation_progress_t_id_fkey" FOREIGN KEY ("elevation_progress_t_id") REFERENCES "public"."elevation_progress"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevation_progress_items" ADD CONSTRAINT "elevation_progress_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevation_progress_reviews" ADD CONSTRAINT "elevation_progress_reviews_decided_by_fkey" FOREIGN KEY ("decided_by") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevation_progress_reviews" ADD CONSTRAINT "elevation_progress_reviews_elevation_id_fkey" FOREIGN KEY ("elevation_id") REFERENCES "public"."elevations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_files" ADD CONSTRAINT "project_files_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_files" ADD CONSTRAINT "project_files_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."equipment_assignments" ADD CONSTRAINT "equipment_assignments_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."equipment_assignments" ADD CONSTRAINT "equipment_assignments_equipment_id_fkey" FOREIGN KEY ("equipment_id") REFERENCES "public"."equipment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."orders" ADD CONSTRAINT "orders_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_notes" ADD CONSTRAINT "project_notes_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_notes" ADD CONSTRAINT "project_notes_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_notes" ADD CONSTRAINT "project_notes_note_type_id_fkey" FOREIGN KEY ("note_type_id") REFERENCES "public"."note_type_configs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."note_type_configs" ADD CONSTRAINT "note_type_configs_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."note_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
