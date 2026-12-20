import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');
const backendDir = join(rootDir, 'backend');
const frontendDir = join(rootDir, 'frontend');
const isWin = process.platform === 'win32';

const venvPython = isWin
  ? join(backendDir, 'venv', 'Scripts', 'python.exe')
  : join(backendDir, 'venv', 'bin', 'python');

const pythonBin = existsSync(venvPython) ? venvPython : isWin ? 'python' : 'python3';

console.log('==> Running backend pytest suite...');
const pyTest = spawnSync(pythonBin, ['-m', 'pytest', '-v'], {
  cwd: backendDir,
  stdio: 'inherit',
});
if (pyTest.error) throw pyTest.error;
if (pyTest.status !== 0) {
  process.exit(pyTest.status ?? 1);
}

console.log('==> Verifying frontend production build...');
const feBuild = process.env.npm_execpath
  ? spawnSync(process.execPath, [process.env.npm_execpath, 'run', 'build'], {
      cwd: frontendDir,
      stdio: 'inherit',
    })
  : spawnSync('npm', ['run', 'build'], {
      cwd: frontendDir,
      stdio: 'inherit',
      shell: isWin,
    });
if (feBuild.error) throw feBuild.error;
if (feBuild.status !== 0) {
  process.exit(feBuild.status ?? 1);
}

console.log('==> All tests and build checks passed.');
