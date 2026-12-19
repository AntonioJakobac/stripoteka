import { createServer } from 'node:http';
import { expect, test } from '@playwright/test';

test('rule 13: says something broke, and recovers on retry', async ({
  page,
}) => {
  const response = await page.goto('http://localhost:3102/');

  expect(response?.status()).toBe(500);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Nešto je puklo, probaj ponovo',
  );
  await expect(page.getByRole('main')).not.toContainText(
    /fetch|localhost|error|digest/i,
  );

  const api = createServer((_request, reply) => {
    reply.setHeader('Content-Type', 'application/json').end('[]');
  });
  await new Promise<void>((resolve) => api.listen(3103, resolve));
  try {
    await page.getByRole('button', { name: 'Probaj ponovo' }).click();
    await expect(page.getByRole('main')).toContainText(
      'U katalogu još nema serijala.',
    );
  } finally {
    api.closeAllConnections();
    api.close();
  }
});
