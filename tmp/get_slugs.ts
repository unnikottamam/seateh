import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const event = await prisma.event.findFirst({
    include: { organization: true }
  })
  if (event && event.organization) {
    console.log(`ORG_SLUG: ${event.organization.slug}`)
    console.log(`EVENT_SLUG: ${event.slug}`)
  } else {
    console.log('No event found')
  }
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
