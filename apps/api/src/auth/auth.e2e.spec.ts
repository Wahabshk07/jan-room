import 'reflect-metadata';
import cookieParser from 'cookie-parser';
import { randomUUID } from 'node:crypto';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../app.module';

function firstSetCookie(raw: string | string[] | undefined) {
  const header = Array.isArray(raw) ? raw[0] : raw;
  if (!header) throw new Error('Expected the response to set a refresh cookie');
  return header;
}

describe('Authentication HTTP flow (integration)', () => {
  let app: INestApplication | undefined;
  let server: ReturnType<INestApplication['getHttpServer']> | undefined;

  beforeAll(async () => {
    app = await NestFactory.create(AppModule, { logger: ['error', 'warn'] });
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    app.enableCors({
      origin: process.env.WEB_URL ?? 'http://localhost:3000',
      credentials: true,
    });
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }));
    await app.init();
    server = app.getHttpServer();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('returns the same password reset confirmation for an unknown email', async () => {
    await request(server!)
      .post('/api/v1/auth/forgot-password')
      .send({ email: `missing-${randomUUID()}@example.com` })
      .expect(201)
      .expect(({ body }) => expect(body.message).toBe(
        'If an account exists for that email, a password reset link has been sent.',
      ));
  });

  it('registers, authenticates, rotates refresh sessions, and logs out', async () => {
    const email = `ci-${randomUUID()}@example.com`;
    const password = 'JamRoom-test-password-2026';
    const displayName = 'CI Listener';

    const registration = await request(server!)
      .post('/api/v1/auth/register')
      .send({ email, password, displayName })
      .expect(201);

    expect(registration.body.accessToken).toEqual(expect.any(String));
    expect(registration.body.user.email).toBe(email);
    expect(registration.body.user.profile.displayName).toBe(displayName);
    const registrationCookie = firstSetCookie(registration.headers['set-cookie']);
    expect(registrationCookie).toContain('HttpOnly');
    expect(registrationCookie).toContain('jam_room_refresh=');
    expect(registration.body).not.toHaveProperty('refreshToken');

    await request(server)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${registration.body.accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.id).toBe(registration.body.user.id);
        expect(body.email).toBe(email);
      });

    await request(server)
      .post('/api/v1/auth/register')
      .send({ email, password, displayName })
      .expect(409);

    await request(server)
      .post('/api/v1/auth/login')
      .send({ email, password: 'wrong-password' })
      .expect(401);

    const login = await request(server)
      .post('/api/v1/auth/login')
      .send({ email, password })
      .expect(201);

    expect(login.body.accessToken).toEqual(expect.any(String));
    const loginCookie = firstSetCookie(login.headers['set-cookie']).split(';')[0];

    const refreshed = await request(server)
      .post('/api/v1/auth/refresh')
      .set('Cookie', loginCookie)
      .expect(201);

    expect(refreshed.body.accessToken).toEqual(expect.any(String));
    const rotatedCookie = firstSetCookie(refreshed.headers['set-cookie']).split(';')[0];

    await request(server)
      .post('/api/v1/auth/refresh')
      .set('Cookie', loginCookie)
      .expect(401);

    await request(server)
      .post('/api/v1/auth/logout')
      .set('Cookie', rotatedCookie)
      .expect(201)
      .expect(({ body }) => expect(body.success).toBe(true));

    await request(server)
      .post('/api/v1/auth/refresh')
      .set('Cookie', rotatedCookie)
      .expect(401);

    await request(server)
      .get('/api/v1/auth/me')
      .expect(401);

    await request(server)
      .post('/api/v1/auth/register')
      .send({ email: 'not-an-email', password: 'short', displayName: 'x', unexpected: true })
      .expect(400);
  });
});
