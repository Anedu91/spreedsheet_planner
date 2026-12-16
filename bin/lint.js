import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const parser = new Bun.Transpiler({ loader: 'js' });
const scripts = new Bun.Glob('**/*.js');

function check(path) {
  try {
    parser.scan(readFileSync(path, 'utf8'));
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
