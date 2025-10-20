-- AlterTable
ALTER TABLE "public"."files" ADD COLUMN     "fileable_id" BIGINT,
ADD COLUMN     "fileable_type" BIGINT;

-- CreateTable
CREATE TABLE "public"."products" (
    "id" SERIAL NOT NULL,
    "uom" TEXT,
    "name" TEXT NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."applications" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "application_type" BIGINT NOT NULL,

    CONSTRAINT "applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."application_product" (
    "id" SERIAL NOT NULL,
    "application_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "qty_per_unit" DECIMAL(12,3) NOT NULL DEFAULT 1,

    CONSTRAINT "application_product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."projects" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "percent_complete" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "created_by" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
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
CREATE TABLE "public"."project_users" (
    "id" SERIAL NOT NULL,
    "project_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,

    CONSTRAINT "project_users_pkey" PRIMARY KEY ("id")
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
    "start_date" DATE NOT NULL DEFAULT CURRENT_DATE,
    "end_date" DATE,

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

-- CreateIndex
CREATE UNIQUE INDEX "applications_name_key" ON "public"."applications"("name");

-- CreateIndex
CREATE UNIQUE INDEX "application_product_application_id_product_id_unique" ON "public"."application_product"("application_id", "product_id");

-- CreateIndex
CREATE INDEX "project_products_product_id_idx" ON "public"."project_products"("product_id");

-- CreateIndex
CREATE INDEX "project_applications_application_id_idx" ON "public"."project_applications"("application_id");

-- CreateIndex
CREATE UNIQUE INDEX "project_users_project_id_user_id_unique" ON "public"."project_users"("project_id", "user_id");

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
CREATE INDEX "elevation_progress_items_elevation_progress_t_id_idx" ON "public"."elevation_progress_items"("elevation_progress_t_id");

-- CreateIndex
CREATE INDEX "elevation_progress_items_application_id_idx" ON "public"."elevation_progress_items"("application_id");

-- CreateIndex
CREATE INDEX "elevation_progress_items_product_id_idx" ON "public"."elevation_progress_items"("product_id");

-- CreateIndex
CREATE INDEX "elevation_progress_reviews_decided_by_idx" ON "public"."elevation_progress_reviews"("decided_by");

-- CreateIndex
CREATE UNIQUE INDEX "elevation_progress_reviews_elevation_id_week_start_unique" ON "public"."elevation_progress_reviews"("elevation_id", "week_start");

-- AddForeignKey
ALTER TABLE "public"."application_product" ADD CONSTRAINT "application_product_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."application_product" ADD CONSTRAINT "application_product_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."projects" ADD CONSTRAINT "projects_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_products" ADD CONSTRAINT "project_products_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_products" ADD CONSTRAINT "project_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_applications" ADD CONSTRAINT "project_applications_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_applications" ADD CONSTRAINT "project_applications_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_users" ADD CONSTRAINT "project_users_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_users" ADD CONSTRAINT "project_users_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."buildings" ADD CONSTRAINT "buildings_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevations" ADD CONSTRAINT "elevations_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "public"."buildings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."building_assignments" ADD CONSTRAINT "building_assignments_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "public"."buildings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."building_assignments" ADD CONSTRAINT "building_assignments_subcontractor_id_fkey" FOREIGN KEY ("subcontractor_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevation_progress" ADD CONSTRAINT "elevation_progress_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevation_progress" ADD CONSTRAINT "elevation_progress_building_id_fkey" FOREIGN KEY ("building_id") REFERENCES "public"."buildings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevation_progress" ADD CONSTRAINT "elevation_progress_elevation_id_fkey" FOREIGN KEY ("elevation_id") REFERENCES "public"."elevations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevation_progress" ADD CONSTRAINT "elevation_progress_submitted_by_fkey" FOREIGN KEY ("submitted_by") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevation_progress_items" ADD CONSTRAINT "elevation_progress_items_elevation_progress_t_id_fkey" FOREIGN KEY ("elevation_progress_t_id") REFERENCES "public"."elevation_progress"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevation_progress_items" ADD CONSTRAINT "elevation_progress_items_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevation_progress_items" ADD CONSTRAINT "elevation_progress_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevation_progress_reviews" ADD CONSTRAINT "elevation_progress_reviews_elevation_id_fkey" FOREIGN KEY ("elevation_id") REFERENCES "public"."elevations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."elevation_progress_reviews" ADD CONSTRAINT "elevation_progress_reviews_decided_by_fkey" FOREIGN KEY ("decided_by") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
