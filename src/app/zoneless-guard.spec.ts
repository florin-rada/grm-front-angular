import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// import.meta.glob is not typed/supported by the Angular Vitest builder, so walk the tree with node fs.
const appRoot = join(process.cwd(), 'src', 'app');

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const files = walk(appRoot)
  .map((f) => f.replace(/\\/g, '/'))
  .filter(
    (f) =>
      (/\/pages\/.*\.component\.ts$/.test(f)) ||
      (/\/layout\/.*\.ts$/.test(f) && !f.endsWith('.spec.ts')),
  );

const SUBSCRIBE_ASSIGNS_FIELD = /\.subscribe\(\{?[\s\S]{0,200}?this\.\w+\s*=(?!=)/;

describe('zoneless render-state guard', () => {
  it('scans page and layout sources', () => {
    expect(files.some((f) => f.includes('/pages/'))).toBe(true);
    expect(files.some((f) => f.includes('/layout/'))).toBe(true);
  });

  for (const file of files) {
    it(`${file}: render state must be signals (zoneless app)`, () => {
      const source = readFileSync(file, 'utf8');
      const offends = SUBSCRIBE_ASSIGNS_FIELD.test(source) && !source.includes('ChangeDetectorRef');
      expect(offends, `${file}: render state must be signals (zoneless app)`).toBe(false);
    });
  }
});
