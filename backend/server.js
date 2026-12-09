import { createApp } from './app.js';
import { env, validateStartupEnv } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { ensureSeededDatabase } from './seed/seedData.js';

async function startServer() {
  validateStartupEnv();
  const dbInfo = await connectDatabase();
  const seedStats = await ensureSeededDatabase({
    includeDemoUsers: process.env.SEED_DEMO_USERS !== 'false',
  });

  const app = createApp();
  app.listen(env.port, () => {
    console.log(
      `SkillShadow API running on http://localhost:${env.port} | DB: ${dbInfo.mode} | Seeded: ${seedStats.competenciesCount} competencies, ${seedStats.modulesCount} modules, ${seedStats.assignmentsCount} assignments`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start SkillShadow API:', err);
  process.exit(1);
});
