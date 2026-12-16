import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SourceTextModule } from 'node:vm';

const scripts = new Bun.Glob('**/*.js');

function check(path, transpiler) {
  try {
    const source = readFileSync(path, 'utf8');
    const module = new SourceTextModule(transpiler ? transpiler.transformSync(source) : source, {
      identifier: path,
    });
    // Bun parses the module lazily. Read the specifiers without linking or evaluating it.
    void module.dependencySpecifiers;
  } catch (error) {
    console.error(path, error);
    process.exitCode = 1;
  }
}

check('server.js');
check('bin/sheetgen.ts', new Bun.Transpiler({ loader: 'ts' }));
for (const dir of ['bin', 'src', 'test', 'web']) {
  for (const file of scripts.scanSync({ cwd: dir, dot: true })) {
    check(join(dir, file));
  }
}
