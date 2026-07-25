import http from 'node:http';
import { config } from './config.js';
import { createApp } from './app.js';
import { initRealtime } from './realtime.js';
import { startDemoSimulator } from './demo-simulator.js';

const app = createApp();
const server = http.createServer(app);
initRealtime(server);

server.listen(config.port, () => {
  console.log('\n──────────────────────────────────────────────');
  console.log(`  Portal do Cliente — Backend`);
  console.log(`  http://localhost:${config.port}`);
  console.log(`  Ambiente: ${config.nodeEnv}`);
  console.log(`  Origens permitidas: ${config.allowedOrigins.join(', ')}`);
  console.log('──────────────────────────────────────────────\n');

  // Simulador de atividade do admin (demonstra o realtime sem CRM aberto).
  // Ative com DEMO_SIMULATOR=true (ligado por padrão em desenvolvimento).
  if (process.env.DEMO_SIMULATOR === 'true' || (!config.isProd && process.env.DEMO_SIMULATOR !== 'false')) {
    startDemoSimulator();
  }

  // Keep-alive: no plano free do Render o serviço hiberna após ~15min sem
  // tráfego. Um self-ping em /health a cada 10min evita o cold start.
  const selfUrl = process.env.RENDER_EXTERNAL_URL;
  if (selfUrl) {
    setInterval(() => {
      fetch(`${selfUrl.replace(/\/$/, '')}/health`).catch(() => {});
    }, 10 * 60 * 1000);
  }
});

// Encerramento gracioso
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => { console.log('\nEncerrando...'); server.close(() => process.exit(0)); });
}
