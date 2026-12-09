import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { ensureSeededDatabase } from './seedData.js';

async function main() {
  try {
    const { mode } = await connectDatabase();
    console.log(`Connected to database (${mode})`);
    const stats = await ensureSeededDatabase({ includeDemoUsers: true });
    console.log('Seed completed:', stats);
  } finally {
    await disconnectDatabase();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
