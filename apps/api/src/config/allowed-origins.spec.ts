import { isAllowedOrigin } from './allowed-origins';

describe('isAllowedOrigin', () => {
  const previousCors = process.env.CORS_ORIGINS;
  const previousWeb = process.env.WEB_URL;

  afterEach(() => {
    if (previousCors === undefined) delete process.env.CORS_ORIGINS;
    else process.env.CORS_ORIGINS = previousCors;
    if (previousWeb === undefined) delete process.env.WEB_URL;
    else process.env.WEB_URL = previousWeb;
  });

  it('allows missing Origin (non-browser clients)', () => {
    process.env.WEB_URL = 'http://localhost:3000';
    delete process.env.CORS_ORIGINS;
    expect(isAllowedOrigin(undefined)).toBe(true);
  });

  it('allows configured origins and rejects others', () => {
    process.env.CORS_ORIGINS = 'http://localhost:3000,https://app.orpheo.test';
    expect(isAllowedOrigin('http://localhost:3000')).toBe(true);
    expect(isAllowedOrigin('https://app.orpheo.test')).toBe(true);
    expect(isAllowedOrigin('https://evil.example')).toBe(false);
  });
});
