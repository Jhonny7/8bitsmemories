import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const compiler = spawn(process.execPath, [require.resolve('typescript/bin/tsc'), '--watch', '--preserveWatchOutput', '-p', 'tsconfig.json'], { stdio: 'inherit' });
const server = spawn(process.execPath, ['--watch', 'dist/backend/src/main.js'], { stdio: 'inherit' });
let closing = false;

function stop() {
  if (closing) return;
  closing = true;
  compiler.kill('SIGTERM');
  server.kill('SIGTERM');
}

process.on('SIGINT', stop);
process.on('SIGTERM', stop);
compiler.on('exit', stop);
server.on('exit', stop);
