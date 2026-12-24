if (process.env.NODE_ENV !== 'test' || process.env.FLAPPY_TEST_SERVER !== 'true') throw new Error('TEST_SERVER_FORBIDDEN');
process.env.FLAPPY_REWARD_TEST_MODE = 'true';
void import('./shared/bootstrap').then(({ bootstrap }) => bootstrap());
