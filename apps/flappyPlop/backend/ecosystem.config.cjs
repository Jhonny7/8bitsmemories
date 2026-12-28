module.exports = {
  apps: [{
    name: 'flappy-plop-backend',
    script: 'dist/backend/src/main.js',
    cwd: __dirname,
    node_args: '--env-file-if-exists=.env',
    instances: 1,
    exec_mode: 'fork',
    env: { NODE_ENV: 'production' },
    max_memory_restart: '512M',
    kill_timeout: 15000,
  }],
};
