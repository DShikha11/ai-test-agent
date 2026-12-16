// A small test agent: requirements -> test plan -> Playwright tests -> report.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';

const Plan = z.object({
  tests: z.array(z.object({
    title: z.string(),
    name: z.string(),
    age: z.number(),
    cover: z.number(),
    expected: z.string().describe('The premium as a whole number, or the exact error text'),
  })),
});

async function askClaude(requirements: string) {
  const response = await new Anthropic().beta.messages.parse({
    model: 'claude-opus-5-5',
    max_tokens: 16_000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'medium', format: betaZodOutputFormat(Plan) },
    messages: [{ role: 'user', content: `Write a short UI test plan for these requirements. Focus on boundary values.\n\n${requirements}` }],
  });
  if (!response.parsed_output) throw new Error(`Claude returned no plan (${response.stop_reason})`);
  return response.parsed_output;
}

// 1. Plan: ask Claude, or use the saved plan with --demo
const demo = process.argv.includes('--demo');
const plan = demo
  ? Plan.parse(JSON.parse(readFileSync('saved-plan.json', 'utf8')))
  : await askClaude(readFileSync('requirements.md', 'utf8'));
console.log(`Planned ${plan.tests.length} tests`);

// 2. Write the Playwright tests
const text = JSON.stringify;
const tests = plan.tests.map((t) => `
test(${text(t.title)}, async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Username').fill('demo');
  await page.getByLabel('Password').fill('demo-pass');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByLabel('Customer name').fill(${text(t.name)});
  await page.getByLabel('Age').fill('${t.age}');
  await page.getByLabel('Cover amount').fill('${t.cover}');
  await page.getByRole('button', { name: 'Get quote' }).click();
  await expect(page.locator(${text(/^\d+$/.test(t.expected) ? '#premium' : '#quote-error')})).toHaveText(${text(t.expected)});
});`);
writeFileSync('generated.spec.ts', `import { expect, test } from '@playwright/test';\n${tests.join('\n')}\n`);

// 3. Run them. Playwright writes the report to playwright-report/
try {
  execFileSync(process.execPath, ['node_modules/@playwright/test/cli.js', 'test'], { stdio: 'inherit' });
} catch {
  process.exitCode = 1;
}
console.log('Open the report with: npm run report');
