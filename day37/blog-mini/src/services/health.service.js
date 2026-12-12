const prisma = require('../lib/prisma');

async function checkDatabase() {
  await prisma.$queryRaw`SELECT 1`;
}

module.exports = {
  checkDatabase,
};
