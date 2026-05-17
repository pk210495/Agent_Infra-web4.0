import { readdir } from 'node:fs/promises';

const testsDir = new URL('./', import.meta.url);
const entries = await readdir(testsDir, { withFileTypes: true });
const testFiles = entries
  .filter((entry) => entry.isFile() && entry.name.endsWith('.test.mjs'))
  .map((entry) => entry.name)
  .sort();

for (const fileName of testFiles) {
  await import(new URL(fileName, testsDir).href);
}
