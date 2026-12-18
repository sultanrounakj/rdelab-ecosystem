// Real-DB integration run:
// E2E_INTEGRATION=1 SUPABASE_URL=https://your-project.supabase.co SUPABASE_SERVICE_ROLE_KEY=... npx playwright test tests/e2e/launchdesk-leads.spec.ts

import { spawn, type ChildProcess } from 'node:child_process';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

const appUrl = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:4321';
let astroServer: ChildProcess | undefined;
let serverOutput = '';

async function appIsReady(): Promise<boolean> {
  try {
    const response = await fetch(`${appUrl}/launchdesk`);
    return response.ok;
  } catch {
    return false;
  }
}

test.beforeAll(async () => {
  if (process.env.E2E_BASE_URL || await appIsReady()) return;

  astroServer = spawn(
    process.execPath,
    [join(process.cwd(), 'node_modules/astro/bin/astro.mjs'), 'dev', '--host', '127.0.0.1', '--port', '4321'],
    { cwd: process.cwd(), stdio: ['ignore', 'pipe', 'pipe'] },
  );
  astroServer.stdout?.on('data', (chunk: Buffer) => {
    serverOutput += chunk.toString();
  });
  astroServer.stderr?.on('data', (chunk: Buffer) => {
    serverOutput += chunk.toString();
  });

  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    if (await appIsReady()) return;
    if (astroServer.exitCode !== null) break;
    await new Promise((resolve) => setTimeout(resolve, 300));
  }

  throw new Error(`Astro did not start for E2E tests.\n${serverOutput.slice(-4000)}`);
});

test.afterAll(async () => {
  if (!astroServer || astroServer.exitCode !== null) return;

  await new Promise<void>((resolve) => {
    const timeout = setTimeout(resolve, 5000);
    astroServer?.once('exit', () => {
      clearTimeout(timeout);
      resolve();
    });
    astroServer?.kill('SIGTERM');
  });
});

test.describe('LaunchDesk — lead form (mocked)', () => {
  test('submits a valid enquiry and shows the confirmation', async ({ page }) => {
    let posted: Record<string, unknown> | undefined;

    await page.route('**/api/launchdesk/lead', async (route) => {
      const payload: unknown = route.request().postDataJSON();
      if (typeof payload === 'object' && payload !== null && !Array.isArray(payload)) {
        posted = payload as Record<string, unknown>;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, id: 'x' }),
      });
    });

    await page.goto(`${appUrl}/launchdesk`);
    await page.locator('input[name="name"]').fill('Test Founder');
    await page.locator('input[name="business_name"]').fill('Test Salon');
    await page.locator('input[name="phone"]').fill('+919999900000');
    await page.locator('input[name="city"]').fill('Patna');
    await page.getByLabel('Package interest').selectOption('growth');
    await page.getByLabel(/Tell us a little about what you need/).fill('Need a booking site in 2 weeks.');
    await page.getByRole('button', { name: 'Send enquiry' }).click();

    await expect(page.getByText(/Thanks — we got your enquiry/i)).toBeVisible();
    expect(posted?.package_interest).toBe('growth');
    expect(posted?.phone).toBe('+919999900000');
    expect(posted?.website).toBeFalsy();
  });

  test('submits the honeypot value for the server to drop', async ({ page }) => {
    let posted: Record<string, unknown> | undefined;

    await page.route('**/api/launchdesk/lead', async (route) => {
      const payload: unknown = route.request().postDataJSON();
      if (typeof payload === 'object' && payload !== null && !Array.isArray(payload)) {
        posted = payload as Record<string, unknown>;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, id: 'x' }),
      });
    });

    await page.goto(`${appUrl}/launchdesk`);
    await page.locator('input[name="name"]').fill('Spam Bot');
    await page.locator('input[name="business_name"]').fill('Bot Co');
    await page.locator('input[name="phone"]').fill('+919999900001');
    await page.locator('input[name="city"]').fill('Patna');
    const honeypot = page.locator('input[name="website"]');
    await honeypot.evaluate((element) => {
      (element as HTMLInputElement).value = 'https://spam.example';
    });
    await expect(honeypot).toHaveValue('https://spam.example');
    await page.getByRole('button', { name: 'Send enquiry' }).click();

    await expect(page.getByText(/Thanks — we got your enquiry/i)).toBeVisible();
    expect(posted?.website).toBe('https://spam.example');
  });
});

test.describe('LaunchDesk — integration (real DB)', () => {
  test('persists a lead with the expected status and package', async ({ page, request }) => {
    test.skip(!process.env.E2E_INTEGRATION, 'Set E2E_INTEGRATION=1 to run');

    const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, '');
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    test.skip(!supabaseUrl || !serviceKey, 'Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to run integration tests');
    if (!supabaseUrl || !serviceKey) return;

    const phone = `+1${Date.now()}`;
    const headers = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
    };

    const queryUrl = `${supabaseUrl}/rest/v1/launchdesk_leads?phone=eq.${encodeURIComponent(phone)}&select=id,status,package_interest`;

    try {
      await page.goto(`${appUrl}/launchdesk`);
      await page.locator('input[name="name"]').fill('LaunchDesk E2E Founder');
      await page.locator('input[name="business_name"]').fill('LaunchDesk E2E Business');
      await page.locator('input[name="phone"]').fill(phone);
      await page.locator('input[name="city"]').fill('Patna');
      await page.getByLabel('Package interest').selectOption('growth');
      await page.getByLabel(/Tell us a little about what you need/).fill('Integration test lead.');
      await page.getByRole('button', { name: 'Send enquiry' }).click();
      await expect(page.getByText(/Thanks — we got your enquiry/i)).toBeVisible();

      const response = await request.get(queryUrl, { headers });
      expect(response.ok()).toBeTruthy();

      const rows = await response.json() as Array<{
        id: string;
        status: string;
        package_interest: string;
      }>;
      expect(rows).toHaveLength(1);
      expect(rows[0]?.status).toBe('new');
      expect(rows[0]?.package_interest).toBe('growth');
    } finally {
      const cleanupResponse = await request.delete(
        `${supabaseUrl}/rest/v1/launchdesk_leads?phone=eq.${encodeURIComponent(phone)}`,
        { headers },
      );
      expect(cleanupResponse.ok()).toBeTruthy();
    }
  });
});
