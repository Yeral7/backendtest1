import type { PrismaClient } from '@prisma/client'

// Seeds a minimal product catalog (SKUs)
// - Binds products to type/spec/variant for consistent lookups
export const seedProducts = async (prisma: PrismaClient) => {
  const findType = (name: string) => prisma.productType.findUnique({ where: { name } })
  const findSpec = (typeId: number, label: string) =>
    prisma.productSpec.findFirst({ where: { typeId, label } })
  const findVariant = (specId: number, finish?: string | null, color?: string | null) =>
    prisma.productVariant.findFirst({ where: { specId, finish: finish ?? undefined, color: color ?? undefined } })

  const ensureSku = async (name: string, params: {
    uom?: string
    notes?: string
    type: string
    specLabel: string
    finish?: string | null
    color?: string | null
  }) => {
    const type = await findType(params.type)
    if (!type) return
    const spec = await findSpec(type.id, params.specLabel)
    if (!spec) return
    const variant = params.finish || params.color ? await findVariant(spec.id, params.finish ?? null, params.color ?? null) : null

    const existing = await prisma.product.findFirst({ where: { name } })
    if (!existing) {
      await prisma.product.create({
        data: {
          name,
          uom: params.uom,
          notes: params.notes,
          typeId: type.id,
          specId: spec.id,
          variantId: variant?.id ?? null,
        },
      })
    }
  }

  // Example SKUs aligned with mock data and generator logic
  await ensureSku('Trim Board 5/4x6x12 Smooth / Arctic White', {
    type: 'Trim Board', specLabel: '5/4x6x12', finish: 'Smooth', color: 'Arctic White', uom: 'pieces',
  })
  await ensureSku('Panel 4x10 Smooth / Arctic White', {
    type: 'Panel', specLabel: '4x10', finish: 'Smooth', color: 'Arctic White', uom: 'pieces',
  })
  await ensureSku('Soffit 16x12 Vented / Arctic White', {
    type: 'Soffit', specLabel: '16x12', finish: 'Vented', color: 'Arctic White', uom: 'pieces',
  })
  await ensureSku('Lap Siding 8.25" plank Smooth / Arctic White', {
    type: 'Lap Siding', specLabel: '8.25" plank', finish: 'Smooth', color: 'Arctic White', uom: 'pieces',
  })
  await ensureSku('Flat Tabs (Box)', {
    type: 'Accessories', specLabel: 'Flat Tabs (Box)', uom: 'pieces', notes: 'box of tabs',
  })
  await ensureSku('Caulk (Tube)', {
    type: 'Accessories', specLabel: 'Caulk (Tube)', uom: 'pieces', notes: '10oz cartridge',
  })
}
