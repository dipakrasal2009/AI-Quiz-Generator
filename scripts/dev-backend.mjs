import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');
const backendDir = join(rootDir, 'backend');
const isWin = process.platform === 'win32';
const backendPort = process.env.BACKEND_PORT || '8000';

function resolvePython() {
  const venvPython = isWin
    ? join(backendDir, 'venv', 'Scripts', 'python.exe')
    : join(backendDir, 'venv', 'bin', 'python');
  if (existsSync(venvPython)) return venvPython;

  for (const cmd of isWin ? ['python', 'py'] : ['python3', 'python']) {
    const check = spawnSync(cmd, ['--version'], { stdio: 'ignore' });
    if (check.status === 0) return cmd;
  }
  throw new Error('Could not locate Python interpreter. Run "npm run install:all" first.');
}

const pythonBin = resolvePython();
const child = spawn(
  pythonBin,
  ['-m', 'uvicorn', 'app.main:app', '--reload', '--host', '127.0.0.1', '--port', backendPort],
  {
    cwd: backendDir,
    stdio: 'inherit',
  }
);

const shutdown = (signal) => {
  if (!child.killed) {
    child.kill(signal);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
