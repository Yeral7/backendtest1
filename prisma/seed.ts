import { PrismaClient } from '@prisma/client'
import { seeders } from './seeders/index'

const prisma = new PrismaClient()

async function main() {
  for (const run of seeders) {
    const name = run.name || 'seeder'
    console.log(`seeding: ${name}`)
    await run(prisma)
  }
  console.log('seed complete')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
