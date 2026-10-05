import { spawnSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const collect = (dir) => {
  const files = [];

  for (const name of readdirSync(dir)) {
    const path = join(dir, name);

    if (statSync(path).isDirectory()) {
      files.push(...collect(path));
      continue;
    }

    if (path.endsWith('.test.ts')) {
      files.push(path);
    }
  }

  return files;
};

import { fileURLToPath } from 'node:url';
const files = collect(fileURLToPath(new URL('.', import.meta.url)));
let failed = 0;

for (const file of files) {
  const result = spawnSync(
    process.execPath,
    [
      '--import',
      './tests/setup.mjs',
      '--import',
      'tsx',
      '--experimental-test-module-mocks',
      '--disable-warning=ExperimentalWarning',
      '--test',
      '--test-reporter=spec',
      file,
    ],
    { stdio: 'inherit' },
  );

  if (result.status !== 0) {
    failed += 1;
  }
}

process.exit(failed === 0 ? 0 : 1);
