import { createBuilder } from './.aspire/modules/aspire.mjs';

const builder = await createBuilder();

// The database from api/docker-compose.yml, so its data stays the same with or without Aspire.
const db = await builder.addExecutable('db', 'docker', '../api', [
  'compose',
  'up',
  'db',
]);

const api = await builder
  .addJavaScriptApp('api', '../api', { runScriptName: 'start:dev' })
  .withNpm({ install: false })
  .withHttpEndpoint({ port: 3000, env: 'PORT', isProxied: false })
  .withHttpHealthCheck({ path: '/series' })
  .waitForStart(db);

await builder
  .addJavaScriptApp('web', '../web')
  .withNpm({ install: false })
  .withHttpEndpoint({ port: 3001, isProxied: false })
  .waitFor(api);

await builder.build().run();
