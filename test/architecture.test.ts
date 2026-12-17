import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { test } from 'node:test';

/** The dependency rule: source code may only point inwards. */
const ALLOWED: Record<string, string[]> = {
  domain: ['domain'],
  application: ['application', 'domain'],
  infrastructure: ['infrastructure', 'application', 'domain'],
  presentation: ['presentation', 'application', 'domain'],
};

for (const [layer, allowed] of Object.entries(ALLOWED)) {
  test(`${layer} only depends on: ${allowed.join(', ')}`, () => {
    for (const file of globSync(`src/${layer}/**/*.ts`)) {
      for (const [, target] of readFileSync(file, 'utf8').matchAll(/from '([^']+)'/g)) {
        if (target!.startsWith('.')) {
          const [dependency] = relative('src', join(dirname(file), target!)).split(/[\\/]/);
          assert.ok(allowed.includes(dependency!), `${file} must not import ${target}`);
        } else {
          assert.ok(layer === 'infrastructure' || layer === 'presentation', `${file} must not import the package ${target}`);
        }
      }
    }
  });
}
