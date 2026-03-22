const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
    const mainStage = await prisma.location.upsert({
        where: { id: 'loc_main' },
        update: {},
        create: {
            id: 'loc_main',
            name: 'Main Stage',
            address: '123 Main Street',
            city: 'Toronto',
            province: 'Ontario',
            postCode: 'M5V 3A8',
            rows: 5,
            cols: 8,
            sections: [
                { name: "VIP", rows: 2, price: 100 },
                { name: "Regular", rows: 3, price: 50 }
            ],
            seatingMap: [
                { row: 1, col: 1, level: "Main Floor", type: "VIP", status: "ACTIVE" },
                { row: 1, col: 2, level: "Main Floor", type: "VIP", status: "ACTIVE" },
                { row: 3, col: 1, level: "Main Floor", type: "REGULAR", status: "ACTIVE" }
            ],
            levels: ['Main Floor']
        },
    })
    console.log({ mainStage })
}

main()
    .then(async () => {
        await prisma.$disconnect()
    })
    .catch(async (e) => {
        console.error(e)
        await prisma.$disconnect()
        process.exit(1)
    })
