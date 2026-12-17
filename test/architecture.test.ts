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
    const files = globSync(`src/${layer}/**/*.ts`);
    assert.ok(files.length > 0);
    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      for (const [, target] of source.matchAll(/from '([^']+)'/g)) {
        if (target!.startsWith('.')) {
          const [dependency] = relative('src', join(dirname(file), target!)).split(/[\\/]/);
          assert.ok(allowed.includes(dependency!), `${file} must not import ${target}`);
        } else {
          assert.ok(layer === 'infrastructure' || layer === 'presentation', `${file} must not import the package ${target}`);
        }
      }
      if (layer === 'domain' || layer === 'application') assert.doesNotMatch(source, /Date\.now\(|Math\.random\(/, file);
    }
  });
}
