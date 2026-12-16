import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SourceTextModule } from 'node:vm';

const scripts = new Bun.Glob('**/*.js');

function check(path) {
  try {
    const module = new SourceTextModule(readFileSync(path, 'utf8'), { identifier: path });
    // Bun parses the module lazily. Read the specifiers without linking or evaluating it.
    void module.dependencySpecifiers;
  } catch (error) {
    console.error(path, error);
    process.exitCode = 1;
  }
}

check('server.js');
for (const dir of ['bin', 'src', 'test', 'web']) {
  for (const file of scripts.scanSync({ cwd: dir, dot: true })) {
    check(join(dir, file));
  }
}
