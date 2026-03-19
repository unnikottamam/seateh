const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  const event = await prisma.event.findFirst({
    include: { organization: true }
  })
  if (event && event.organization) {
    console.log(`URL: /events/${event.organization.slug}/${event.slug}`)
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
