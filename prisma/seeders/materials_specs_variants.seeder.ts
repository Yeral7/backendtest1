import type { PrismaClient } from '@prisma/client'

// Seeds Product Types, Specs (coverage knobs), and Variants (finish/color)
export const seedMaterialsSpecsVariants = async (prisma: PrismaClient) => {
  // 1) Product Types
  const typeNames = ['Trim Board', 'Panel', 'Soffit', 'Lap Siding', 'Accessories']
  for (const name of typeNames) {
    await prisma.productType.upsert({
      where: { name },
      update: {},
      create: { name },
    })
  }

  const typeByName = Object.fromEntries(
    await Promise.all(
      typeNames.map(async (name) => {
        const t = await prisma.productType.findUnique({ where: { name } })
        return [name, t!.id] as const
      }),
    ),
  )

  // 2) Product Specs per type (strings for decimals)
  const ensureSpec = async (
    typeName: string,
    spec: {
      label: string
      uom: string
      pieceLengthIn?: number | null
      piecesPerLf?: string | null
      areaPerPieceSf?: string | null
      piecesPerSq?: string | null
      piecesPerEach?: string | null
      wastePctDefault?: string | null
      packSize?: number | null
      allowCutting?: boolean
      minOffcutIn?: number | null
    },
  ) => {
    const typeId = typeByName[typeName]
    if (!typeId) return
    const existing = await prisma.productSpec.findFirst({ where: { typeId, label: spec.label } })
    if (!existing) {
      await prisma.productSpec.create({
        data: {
          typeId,
          label: spec.label,
          uom: spec.uom,
          pieceLengthIn: spec.pieceLengthIn ?? null,
          piecesPerLf: (spec.piecesPerLf as any) ?? null,
          areaPerPieceSf: (spec.areaPerPieceSf as any) ?? null,
          piecesPerSq: (spec.piecesPerSq as any) ?? null,
          piecesPerEach: (spec.piecesPerEach as any) ?? null,
          wastePctDefault: (spec.wastePctDefault as any) ?? null,
          packSize: spec.packSize ?? null,
          allowCutting: spec.allowCutting ?? true,
          minOffcutIn: spec.minOffcutIn ?? null,
        },
      })
    }
  }

  await ensureSpec('Trim Board', {
    label: '5/4x6x12',
    uom: 'pieces',
    pieceLengthIn: 144,
    allowCutting: true,
    minOffcutIn: 12,
    wastePctDefault: '10.00',
  })
  await ensureSpec('Panel', {
    label: '4x10',
    uom: 'pieces',
    piecesPerSq: '2.500',
  })
  await ensureSpec('Soffit', {
    label: '16x12',
    uom: 'pieces',
    piecesPerEach: '1.000',
  })
  await ensureSpec('Lap Siding', {
    label: '8.25" plank',
    uom: 'pieces',
    piecesPerSq: '7.000',
  })
  await ensureSpec('Accessories', {
    label: 'Flat Tabs (Box)',
    uom: 'pieces',
    piecesPerEach: '1.000',
  })
  await ensureSpec('Accessories', {
    label: 'Caulk (Tube)',
    uom: 'pieces',
    piecesPerEach: '1.000',
  })

  // 3) Variants for selected specs (finish/color)
  const spec = async (typeName: string, label: string) =>
    prisma.productSpec.findFirst({ where: { typeId: typeByName[typeName], label } })

  const ensureVariant = async (
    specId: number | undefined,
    finish: string | null,
    color: string | null,
  ) => {
    if (!specId) return
    const existing = await prisma.productVariant.findFirst({ where: { specId, finish: finish ?? undefined, color: color ?? undefined } })
    if (!existing) {
      await prisma.productVariant.create({ data: { specId, finish: finish ?? undefined, color: color ?? undefined } })
    }
  }

  const trimSpec = await spec('Trim Board', '5/4x6x12')
  const panelSpec = await spec('Panel', '4x10')
  const soffitSpec = await spec('Soffit', '16x12')
  const lapSpec = await spec('Lap Siding', '8.25" plank')

  await ensureVariant(trimSpec?.id, 'Smooth', 'Arctic White')
  await ensureVariant(panelSpec?.id, 'Smooth', 'Arctic White')
  await ensureVariant(soffitSpec?.id, 'Vented', 'Arctic White')
  await ensureVariant(lapSpec?.id, 'Smooth', 'Arctic White')
}
