import { validateEnvironment } from './env.validation';

describe('API deployment topology validation', () => {
  const required = {
    NODE_ENV: 'test',
    DATABASE_URL: 'postgresql://localhost/orpheo',
    REDIS_URL: 'redis://localhost:6379',
    JWT_ACCESS_SECRET: 'a'.repeat(32),
    JWT_REFRESH_SECRET: 'b'.repeat(32),
  };
  const previous = process.env.API_REPLICAS;

  afterAll(() => {
    if (previous === undefined) delete process.env.API_REPLICAS;
    else process.env.API_REPLICAS = previous;
  });

  it('defaults to a single API replica', () => {
    delete process.env.API_REPLICAS;
    expect(validateEnvironment(required).API_REPLICAS).toBe(1);
  });

  it('requires Resend credentials in production', () => {
    expect(() => validateEnvironment({ ...required, NODE_ENV: 'production' })).toThrow(/RESEND_API_KEY is required/);
  });

  it('allows multiple API replicas when the Redis socket adapter is configured', () => {
    process.env.API_REPLICAS = '2';
    expect(validateEnvironment({
      ...required,
      SOCKET_IO_ADAPTER: 'redis',
    }).API_REPLICAS).toBe(2);
  });
});
