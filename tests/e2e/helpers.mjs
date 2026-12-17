import { chromium } from 'playwright-core';
import { startServer as serve } from '../../tools/serve.mjs';

export async function startServer() {
  const server = await serve(0);
  return { base: `http://localhost:${server.address().port}`, close: () => new Promise((r) => server.close(r)) };
}

export const browser = () => chromium.launch({ channel: 'msedge' });

export async function routeSettings(page, settings) {
  await page.route('**/data/settings.json', (route) =>
    settings === null ? route.fulfill({ status: 500, body: 'down' }) : route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(settings) }));
}
