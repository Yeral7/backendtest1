import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MaterialsService {
  constructor(private readonly prisma: PrismaService) {}

  getTypes() {
    return this.prisma.productType.findMany({ orderBy: { name: 'asc' } });
  }

  getSpecs(typeId?: number) {
    return this.prisma.productSpec.findMany({
      where: typeId ? { typeId } : undefined,
      orderBy: { label: 'asc' },
    });
  }

  getVariants(specId?: number) {
    return this.prisma.productVariant.findMany({
      where: specId ? { specId } : undefined,
      orderBy: [{ finish: 'asc' }, { color: 'asc' }],
    });
  }

  getProducts(params: { specId?: number; variantId?: number; q?: string }) {
    const { specId, variantId, q } = params || {};
    return this.prisma.product.findMany({
      where: {
        AND: [
          specId ? { specId } : {},
          variantId ? { variantId } : {},
          q
            ? {
                OR: [
                  { name: { contains: q, mode: 'insensitive' } },
                  { notes: { contains: q, mode: 'insensitive' } },
                ],
              }
            : {},
        ],
      },
      orderBy: { name: 'asc' },
    });
  }

  getApplications() {
    return this.prisma.application.findMany({ orderBy: { name: 'asc' } });
  }

  getProductUses() {
    return this.prisma.productUse.findMany({ orderBy: { name: 'asc' } });
  }
}
