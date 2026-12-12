import 'reflect-metadata';
import cookieParser from 'cookie-parser';
import { randomUUID } from 'node:crypto';
import { json, urlencoded } from 'express';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../app.module';

const WEB_ORIGIN = process.env.WEB_URL ?? 'http://localhost:3000';

describe('Security authorization matrix (integration)', () => {
  let app: INestApplication;
  let server: ReturnType<INestApplication['getHttpServer']>;
  let hostToken: string;
  let outsiderToken: string;
  let hostCookie: string;
  let privateRoomId: string;
  let publicRoomId: string;
  let uploadTrackId: string;

  beforeAll(async () => {
    process.env.WEB_URL = WEB_ORIGIN;
    process.env.CORS_ORIGINS = WEB_ORIGIN;
    app = await NestFactory.create(AppModule, { logger: false, abortOnError: false, bodyParser: false });
    app.setGlobalPrefix('api/v1');
    app.use(json({ limit: '256kb' }));
    app.use(urlencoded({ limit: '256kb', extended: true }));
    app.use(cookieParser());
    app.enableCors({ origin: WEB_ORIGIN, credentials: true });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    server = app.getHttpServer();

    const register = async (label: string) => {
      const response = await request(server)
        .post('/api/v1/auth/register')
        .set('Origin', WEB_ORIGIN)
        .send({
          email: `${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${randomUUID()}@example.com`,
          password: 'Orpheo-test-password-2026',
          displayName: label,
        })
        .expect(201);
      const setCookie = response.headers['set-cookie'];
      const cookieHeader = Array.isArray(setCookie) ? setCookie[0] : setCookie;
      return {
        token: response.body.accessToken as string,
        cookie: String(cookieHeader).split(';')[0],
      };
    };

    const host = await register('Security Host');
    const outsider = await register('Security Outsider');
    hostToken = host.token;
    hostCookie = host.cookie;
    outsiderToken = outsider.token;

    const privateRoom = await request(server).post('/api/v1/rooms')
      .set('Authorization', `Bearer ${hostToken}`)
      .set('Origin', WEB_ORIGIN)
      .send({ name: 'Private security room', visibility: 'PRIVATE', capacity: 4 })
      .expect(201);
    privateRoomId = privateRoom.body.id as string;

    const publicRoom = await request(server).post('/api/v1/rooms')
      .set('Authorization', `Bearer ${hostToken}`)
      .set('Origin', WEB_ORIGIN)
      .send({ name: 'Public security room', visibility: 'PUBLIC', capacity: 4 })
      .expect(201);
    publicRoomId = publicRoom.body.id as string;

    const upload = await request(server).post('/api/v1/music/uploads')
      .set('Authorization', `Bearer ${hostToken}`)
      .field('title', 'Host only track')
      .field('licenseConfirmed', 'true')
      .attach('file', Buffer.from('ID3security-matrix'), { filename: 'matrix.mp3', contentType: 'audio/mpeg' })
      .expect(201);
    uploadTrackId = upload.body.id as string;
  });

  afterAll(async () => app.close());

  it('rejects cookie refresh from an untrusted Origin', async () => {
    await request(server)
      .post('/api/v1/auth/refresh')
      .set('Origin', 'https://evil.example')
      .set('Cookie', hostCookie)
      .expect(400);
  });

  it('denies non-members private room queue, playback and messages', async () => {
    await request(server).get(`/api/v1/rooms/${privateRoomId}/queue`)
      .set('Authorization', `Bearer ${outsiderToken}`).expect(404);
    await request(server).get(`/api/v1/rooms/${privateRoomId}/playback`)
      .set('Authorization', `Bearer ${outsiderToken}`).expect(404);
    await request(server).get(`/api/v1/rooms/${privateRoomId}/messages`)
      .set('Authorization', `Bearer ${outsiderToken}`).expect(404);
    await request(server).post(`/api/v1/rooms/${privateRoomId}/messages`)
      .set('Authorization', `Bearer ${outsiderToken}`)
      .send({ content: 'intrusion' }).expect(404);
  });

  it('denies outsiders from mutating another room queue and reading host uploads', async () => {
    await request(server).post(`/api/v1/rooms/${publicRoomId}/queue`)
      .set('Authorization', `Bearer ${outsiderToken}`)
      .send({ trackId: uploadTrackId })
      .expect((res) => expect([403, 404]).toContain(res.status));

    await request(server).get(`/api/v1/music/tracks/${uploadTrackId}/audio`)
      .set('Authorization', `Bearer ${outsiderToken}`)
      .expect(403);

    await request(server).get(`/api/v1/rooms/${publicRoomId}/music/tracks/${uploadTrackId}/audio`)
      .set('Authorization', `Bearer ${outsiderToken}`)
      .expect((res) => expect([403, 404]).toContain(res.status));
  });

  it('rejects oversized JSON bodies', async () => {
    const oversized = { email: `${'a'.repeat(300_000)}@example.com`, password: 'x', displayName: 'x' };
    await request(server)
      .post('/api/v1/auth/register')
      .set('Origin', WEB_ORIGIN)
      .send(oversized)
      .expect(413);
  });

  it('revokes access after logout for the refresh cookie session', async () => {
    await request(server)
      .post('/api/v1/auth/logout')
      .set('Origin', WEB_ORIGIN)
      .set('Cookie', hostCookie)
      .expect(201);
    await request(server)
      .post('/api/v1/auth/refresh')
      .set('Origin', WEB_ORIGIN)
      .set('Cookie', hostCookie)
      .expect(401);
  });
});
