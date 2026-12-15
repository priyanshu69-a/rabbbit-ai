const { spawn } = require('node:child_process');
const path = require('node:path');

const services = [
  spawn(process.execPath, [path.join(__dirname, 'server.js')], { stdio: 'inherit' }),
  spawn(process.execPath, [path.join(__dirname, '..', 'mcp-server', 'index.js')], { stdio: 'inherit' })
];
let stopping = false;

function stopServices(signal) {
  if (stopping) return;
  stopping = true;
  for (const service of services) {
    if (service.exitCode === null && !service.killed) service.kill(signal);
  }
}

for (const service of services) {
  service.on('error', (error) => {
    console.error(`Could not start service: ${error.message}`);
    process.exitCode = 1;
    stopServices('SIGTERM');
  });
  service.on('exit', (code, signal) => {
    if (!stopping) {
      process.exitCode = code || (signal ? 1 : 0);
      stopServices('SIGTERM');
    }
  });
}

process.on('SIGINT', () => stopServices('SIGINT'));
process.on('SIGTERM', () => stopServices('SIGTERM'));
