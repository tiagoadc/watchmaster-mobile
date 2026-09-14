const { spawnSync } = require('child_process');
const path = require('path');

const easBin = path.join(__dirname, '..', 'node_modules', 'eas-cli', 'bin', 'run');
const result = spawnSync(process.execPath, [easBin, ...process.argv.slice(2)], {
  stdio: 'inherit',
  shell: false,
});

process.exit(result.status ?? 1);
