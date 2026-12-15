import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

async function startServer() {
  const conn = await connectDB();
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`VeilTrace backend listening on port ${env.port} (${env.nodeEnv}) | DB: ${conn.name}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start VeilTrace backend:', err.message);
  process.exit(1);
});
