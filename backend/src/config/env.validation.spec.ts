import { validateEnvironment } from './env.validation.js';

describe('validateEnvironment', () => {
  const validConfig = {
    DATABASE_URL: 'postgresql://localhost/taskdb',
    DIRECT_URL: 'postgresql://localhost/taskdb',
    CORS_ORIGIN: 'http://localhost:3000',
    JWT_SECRET: 'a'.repeat(32),
  };

  it('accepts valid configuration and applies defaults', () => {
    expect(validateEnvironment(validConfig)).toMatchObject({
      ...validConfig,
      NODE_ENV: 'development',
      PORT: 3001,
      JWT_EXPIRES_IN: '2h',
      SEED_DEMO_DATA: false,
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

  it('throws when JWT_SECRET is missing or too short', () => {
    expect(() =>
      validateEnvironment({ ...validConfig, JWT_SECRET: undefined }),
    ).toThrow(/JWT_SECRET/);
    expect(() =>
      validateEnvironment({ ...validConfig, JWT_SECRET: 'too-short' }),
    ).toThrow(/JWT_SECRET/);
  });

  it('throws when JWT_EXPIRES_IN is invalid', () => {
    expect(() =>
      validateEnvironment({ ...validConfig, JWT_EXPIRES_IN: '2 weeks' }),
    ).toThrow(/JWT_EXPIRES_IN/);
  });

  it('accepts only true or false for SEED_DEMO_DATA', () => {
    expect(validateEnvironment({ ...validConfig, SEED_DEMO_DATA: 'true' }).SEED_DEMO_DATA).toBe(true);
    expect(validateEnvironment({ ...validConfig, SEED_DEMO_DATA: 'false' }).SEED_DEMO_DATA).toBe(false);
    expect(() => validateEnvironment({ ...validConfig, SEED_DEMO_DATA: 'yes' })).toThrow(/SEED_DEMO_DATA/);
  });
});
