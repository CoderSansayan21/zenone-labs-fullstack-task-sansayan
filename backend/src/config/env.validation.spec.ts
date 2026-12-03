import { validateEnvironment } from './env.validation.js';

describe('validateEnvironment', () => {
  const validConfig = {
    DATABASE_URL: 'postgresql://localhost/taskdb',
    DIRECT_URL: 'postgresql://localhost/taskdb',
    CORS_ORIGIN: 'http://localhost:3000',
  };

  it('accepts valid configuration and applies defaults', () => {
    expect(validateEnvironment(validConfig)).toMatchObject({
      ...validConfig,
      NODE_ENV: 'development',
      PORT: 3001,
    });
  });

  it('throws when DATABASE_URL is missing', () => {
    expect(() => validateEnvironment({ ...validConfig, DATABASE_URL: undefined })).toThrow(
      /DATABASE_URL/,
    );
  });

  it('throws when NODE_ENV is invalid', () => {
    expect(() =>
      validateEnvironment({ ...validConfig, NODE_ENV: 'staging' }),
    ).toThrow(/NODE_ENV/);
  });
});
