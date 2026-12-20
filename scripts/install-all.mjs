import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');
const frontendDir = join(rootDir, 'frontend');
const backendDir = join(rootDir, 'backend');
const isWin = process.platform === 'win32';

function run(cmd, args, cwd, useShell = false) {
  const result = spawnSync(cmd, args, { cwd, stdio: 'inherit', shell: useShell });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function runNpm(args, cwd) {
  if (process.env.npm_execpath) {
    run(process.execPath, [process.env.npm_execpath, ...args], cwd, false);
  } else {
    run('npm', args, cwd, isWin);
  }
}

function findSystemPython() {
  const candidates = isWin ? ['python', 'py'] : ['python3', 'python'];
  for (const cmd of candidates) {
    const res = spawnSync(cmd, ['--version'], { stdio: 'ignore' });
    if (res.status === 0) return cmd;
  }
  throw new Error('Python 3.10+ was not found on PATH. Please install Python first.');
}

console.log('==> Installing frontend dependencies...');
runNpm(['install'], frontendDir);

const venvPython = isWin
  ? join(backendDir, 'venv', 'Scripts', 'python.exe')
  : join(backendDir, 'venv', 'bin', 'python');

if (!existsSync(venvPython)) {
  console.log('==> Creating Python virtual environment in backend/venv...');
  const sysPython = findSystemPython();
  run(sysPython, ['-m', 'venv', 'venv'], backendDir);
}

console.log('==> Installing backend Python dependencies...');
run(venvPython, ['-m', 'pip', 'install', '-r', 'requirements.txt'], backendDir);

const envFile = join(backendDir, '.env');
const envExample = join(backendDir, '.env.example');
if (!existsSync(envFile) && existsSync(envExample)) {
  copyFileSync(envExample, envFile);
  console.log('==> Created backend/.env from backend/.env.example (remember to set GROQ_API_KEY).');
}

console.log('==> All dependencies installed successfully.');
