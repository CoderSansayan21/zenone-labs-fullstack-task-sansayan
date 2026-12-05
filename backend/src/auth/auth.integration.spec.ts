import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { APP_GUARD } from '@nestjs/core';
import { Role } from '@prisma/client';
import request from 'supertest';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtStrategy } from './jwt.strategy.js';
import { HealthController } from '../health/health.controller.js';
import { AllExceptionsFilter } from '../common/filters/all-exceptions.filter.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from '../users/users.service.js';

describe('Authentication integration', () => {
  const secret = 'integration-test-secret-with-at-least-32-chars';
  const user = {
    id: 'user-id',
    name: 'Jane Doe',
    email: 'jane@example.com',
    role: Role.USER,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  };
  let app: INestApplication;
  let jwtService: JwtService;
  let findById: ReturnType<typeof vi.fn>;
  let findByEmailWithHash: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    findById = vi.fn().mockResolvedValue(user);
    findByEmailWithHash = vi.fn().mockResolvedValue(null);
    const moduleRef = await Test.createTestingModule({
      imports: [
        PassportModule,
        JwtModule.register({ secret, signOptions: { expiresIn: '2h' } }),
      ],
      controllers: [AuthController, HealthController],
      providers: [
        AuthService,
        JwtStrategy,
        JwtAuthGuard,
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        {
          provide: ConfigService,
          useValue: { getOrThrow: vi.fn().mockReturnValue(secret) },
        },
        {
          provide: UsersService,
          useValue: { findById, findByEmailWithHash, create: vi.fn() },
        },
        {
          provide: PrismaService,
          useValue: { $queryRaw: vi.fn().mockResolvedValue([]) },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
    jwtService = app.get(JwtService);
  });

  afterEach(async () => {
    await app.close();
  });

  function token(service = jwtService, options?: Parameters<JwtService['sign']>[1]) {
    return service.sign({ sub: user.id, role: user.role }, options);
  }

  it('allows public health checks', async () => {
    await request(app.getHttpServer()).get('/health').expect(200, { status: 'ok' });
  });

  it('protects /auth/me when no token is supplied', async () => {
    await request(app.getHttpServer()).get('/auth/me').expect(401);
  });

  it('returns the database user for a valid token without passwordHash', async () => {
    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${token()}`)
      .expect(200);

    expect(response.body).toEqual({
      ...user,
      createdAt: user.createdAt.toISOString(),
    });
    expect(response.body).not.toHaveProperty('passwordHash');
  });

  it('rejects a tampered token', async () => {
    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${token()}tampered`)
      .expect(401);
  });

  it('rejects a token signed with a different secret', async () => {
    const differentSecretToken = token(
      new JwtService({ secret: 'different-secret-that-is-long-enough' }),
    );

    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${differentSecretToken}`)
      .expect(401);
  });

  it('rejects an expired token', async () => {
    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${token(jwtService, { expiresIn: '-1s' })}`)
      .expect(401);
  });

  it('rejects a valid token when the user no longer exists', async () => {
    findById.mockResolvedValue(null);

    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${token()}`)
      .expect(401);
  });

  it('returns the standard error shape for invalid login credentials', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'jane@example.com', password: 'WrongPassword1' })
      .expect(401);

    expect(response.body).toEqual({
      statusCode: 401,
      message: 'Invalid email or password',
      error: 'Unauthorized',
      path: '/auth/login',
      timestamp: expect.any(String),
    });
  });
});
