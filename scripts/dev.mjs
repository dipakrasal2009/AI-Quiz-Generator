import { spawn } from 'node:child_process';
import net from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');
const isWin = process.platform === 'win32';

function isPortAvailable(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => {
      server.close(() => resolve(true));
    });
    server.listen(port, '127.0.0.1');
  });
}

async function findBackendPort(preferred = 8000) {
  if (process.env.BACKEND_PORT) {
    return Number(process.env.BACKEND_PORT);
  }
  for (let port = preferred; port < preferred + 20; port += 1) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  return preferred;
}

const backendPort = await findBackendPort(8000);
if (backendPort !== 8000) {
  console.log(`[LAUNCHER] Port 8000 is occupied; starting FastAPI backend on port ${backendPort} (Vite proxy updated automatically).`);
} else {
  console.log(`[LAUNCHER] Starting FastAPI on http://localhost:${backendPort} and Vite on http://localhost:5173`);
}

const concurrentlyBin = join(rootDir, 'node_modules', 'concurrently', 'dist', 'bin', 'concurrently.js');
const npmCmd = process.env.npm_execpath
  ? `"${process.execPath}" "${process.env.npm_execpath}" --prefix frontend run dev`
  : 'npm --prefix frontend run dev';

const child = spawn(
  process.execPath,
  [
    concurrentlyBin,
    '--kill-others',
    '--names',
    'BACKEND,FRONTEND',
    '--prefix-colors',
    'magenta,cyan',
    'node scripts/dev-backend.mjs',
    npmCmd,
  ],
  {
    cwd: rootDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      BACKEND_PORT: String(backendPort),
    },
    shell: isWin && !process.env.npm_execpath,
  }
);

const forwardSignal = (signal) => {
  if (!child.killed) child.kill(signal);
};

process.on('SIGINT', () => forwardSignal('SIGINT'));
process.on('SIGTERM', () => forwardSignal('SIGTERM'));

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
