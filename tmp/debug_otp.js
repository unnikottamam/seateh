const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function debug() {
    const email = 'unnikottamam@gmail.com';
    console.log(`Checking user: ${email}`);
    const user = await prisma.user.findUnique({
        where: { email },
        select: {
            id: true,
            email: true,
            twoFactorCode: true,
            twoFactorExpiry: true,
            role: true
        }
    });

    console.log('User data from Prisma:');
    console.log(JSON.stringify(user, null, 2));
    
    process.exit(0);
}

debug().catch(err => {
    console.error(err);
    process.exit(1);
});
