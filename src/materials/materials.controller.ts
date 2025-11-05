import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { MaterialsService } from './materials.service';
import { AuthGuard } from '../auth/auth.guard';

// Read-only catalog-like endpoints for materials
@UseGuards(AuthGuard)
@Controller('materials')
export class MaterialsController {
  constructor(private readonly svc: MaterialsService) {}

  // GET /api/v1/materials/types
  @Get('types')
  getTypes() {
    return this.svc.getTypes();
  }

  // GET /api/v1/materials/specs?typeId=
  @Get('specs')
  getSpecs(@Query('typeId') typeId?: string) {
    return this.svc.getSpecs(typeId ? Number(typeId) : undefined);
  }

  // GET /api/v1/materials/variants?specId=
  @Get('variants')
  getVariants(@Query('specId') specId?: string) {
    return this.svc.getVariants(specId ? Number(specId) : undefined);
  }

  // GET /api/v1/materials/products?specId=&variantId=&q=
  @Get('products')
  getProducts(
    @Query('specId') specId?: string,
    @Query('variantId') variantId?: string,
    @Query('q') q?: string,
  ) {
    return this.svc.getProducts({
      specId: specId ? Number(specId) : undefined,
      variantId: variantId ? Number(variantId) : undefined,
      q: q || undefined,
    });
  }

  // GET /api/v1/materials/applications
  @Get('applications')
  getApplications() {
    return this.svc.getApplications();
  }

  // GET /api/v1/materials/product-uses
  @Get('product-uses')
  getProductUses() {
    return this.svc.getProductUses();
  }
}
