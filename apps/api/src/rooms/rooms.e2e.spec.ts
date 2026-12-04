import 'reflect-metadata';
import cookieParser from 'cookie-parser';
import { randomUUID } from 'node:crypto';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../app.module';

describe('Rooms HTTP integration', () => {
  let app: INestApplication;
  let server: ReturnType<INestApplication['getHttpServer']>;
  let hostToken: string;
  let memberToken: string;
  let secondMemberToken: string;
  let thirdMemberToken: string;

  beforeAll(async () => {
    app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    app.enableCors({ origin: process.env.WEB_URL ?? 'http://localhost:3000', credentials: true });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    server = app.getHttpServer();

    const register = async (label: string) => {
      const response = await request(server).post('/api/v1/auth/register').send({
        email: `${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${randomUUID()}@example.com`,
        password: 'JamRoom-test-password-2026',
        displayName: label,
      }).expect(201);
      return response.body.accessToken as string;
    };
    hostToken = await register('Room Host');
    memberToken = await register('Room Member');
    secondMemberToken = await register('Second Room Member');
    thirdMemberToken = await register('Third Room Member');
  });

  afterAll(async () => app.close());

  it('serializes concurrent joins at the room capacity boundary', async () => {
    const created = await request(server).post('/api/v1/rooms')
      .set('Authorization', `Bearer ${hostToken}`).send({ name: 'Concurrent capacity', capacity: 2 }).expect(201);
    const roomId = created.body.id as string;
    const results = await Promise.all([
      request(server).post(`/api/v1/rooms/${roomId}/join`).set('Authorization', `Bearer ${memberToken}`),
      request(server).post(`/api/v1/rooms/${roomId}/join`).set('Authorization', `Bearer ${secondMemberToken}`),
      request(server).post(`/api/v1/rooms/${roomId}/join`).set('Authorization', `Bearer ${thirdMemberToken}`),
    ]);
    expect(results.filter((result) => result.status === 201)).toHaveLength(1);
    expect(results.filter((result) => result.status === 409)).toHaveLength(2);
    await request(server).get(`/api/v1/rooms/${roomId}/members`).set('Authorization', `Bearer ${hostToken}`)
      .expect(200).expect(({ body }) => expect(body).toHaveLength(2));
    await request(server).get(`/api/v1/rooms/${roomId}`).set('Authorization', `Bearer ${hostToken}`)
      .expect(200).expect(({ body }) => expect(body.memberCount).toBe(2));
  });

  it('creates, discovers, joins, invites, enforces host permissions and deletes rooms', async () => {
    await request(server).post('/api/v1/rooms').send({ name: 'Unauthenticated room' }).expect(401);
    await request(server).post('/api/v1/rooms')
      .set('Authorization', `Bearer ${hostToken}`).send({ name: 'x' }).expect(400);

    const created = await request(server).post('/api/v1/rooms')
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ name: 'Phase 3 room', visibility: 'PUBLIC', capacity: 3 })
      .expect(201);
    const roomId = created.body.id as string;
    expect(created.body.memberCount).toBe(1);

    await request(server).get('/api/v1/rooms').expect(200).expect(({ body }) => {
      expect(body.items.some((room: { id: string }) => room.id === roomId)).toBe(true);
    });

    await request(server).post(`/api/v1/rooms/${roomId}/join`)
      .set('Authorization', `Bearer ${memberToken}`).expect(201);

    await request(server).post(`/api/v1/rooms/${roomId}/join`)
      .set('Authorization', `Bearer ${secondMemberToken}`).expect(201);

    await request(server).post(`/api/v1/rooms/${roomId}/join`)
      .set('Authorization', `Bearer ${memberToken}`).expect(201)
      .expect(({ body }) => expect(body.joined).toBe(false));

    await request(server).post(`/api/v1/rooms/${roomId}/join`)
      .set('Authorization', `Bearer ${thirdMemberToken}`).expect(409);

    await request(server).get(`/api/v1/rooms/${roomId}/members`)
      .set('Authorization', `Bearer ${memberToken}`).expect(200)
      .expect(({ body }) => expect(body).toHaveLength(3));

    await request(server).patch(`/api/v1/rooms/${roomId}`)
      .set('Authorization', `Bearer ${memberToken}`).send({ name: 'Hijacked' }).expect(403);

    await request(server).post(`/api/v1/rooms/${roomId}/leave`)
      .set('Authorization', `Bearer ${hostToken}`).expect(409);
    await request(server).delete(`/api/v1/rooms/${roomId}/members/00000000-0000-4000-8000-000000000000`)
      .set('Authorization', `Bearer ${hostToken}`).expect(404);

    const transferableRoom = await request(server).post('/api/v1/rooms')
      .set('Authorization', `Bearer ${hostToken}`).send({ name: 'Transfer ownership', capacity: 3 }).expect(201);
    const transferableId = transferableRoom.body.id as string;
    await request(server).post(`/api/v1/rooms/${transferableId}/join`).set('Authorization', `Bearer ${memberToken}`).expect(201);
    const memberId = (await request(server).get('/api/v1/auth/me').set('Authorization', `Bearer ${memberToken}`)).body.id;
    await request(server).post(`/api/v1/rooms/${transferableId}/transfer-ownership`)
      .set('Authorization', `Bearer ${hostToken}`).send({ newHostId: memberId }).expect(201);
    await request(server).patch(`/api/v1/rooms/${transferableId}`)
      .set('Authorization', `Bearer ${memberToken}`).send({ name: 'New host owns it' }).expect(200);
    const oldHostId = (await request(server).get('/api/v1/auth/me').set('Authorization', `Bearer ${hostToken}`)).body.id;
    await request(server).delete(`/api/v1/rooms/${transferableId}/members/${oldHostId}`)
      .set('Authorization', `Bearer ${memberToken}`).expect(200);
    await request(server).get(`/api/v1/rooms/${transferableId}/members`).set('Authorization', `Bearer ${memberToken}`)
      .expect(200).expect(({ body }) => expect(body).toHaveLength(1));

    const privateRoom = await request(server).post('/api/v1/rooms')
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ name: 'Invite only', visibility: 'PRIVATE', capacity: 3 }).expect(201);
    await request(server).get(`/api/v1/rooms/${privateRoom.body.id}`).expect(404);

    await request(server).get('/api/v1/rooms').expect(200).expect(({ body }) => {
      expect(body.items.some((room: { id: string }) => room.id === privateRoom.body.id)).toBe(false);
    });

    const invite = await request(server).post(`/api/v1/rooms/${privateRoom.body.id}/invites`)
      .set('Authorization', `Bearer ${hostToken}`).send({ maxUses: 1 }).expect(201);
    expect(invite.body.token).toBeTruthy();

    await request(server).post('/api/v1/rooms/invites/accept')
      .set('Authorization', `Bearer ${memberToken}`).send({ token: invite.body.token }).expect(201);

    await request(server).post('/api/v1/rooms/invites/accept')
      .set('Authorization', `Bearer ${secondMemberToken}`).send({ token: invite.body.token }).expect(404);

    await request(server).get(`/api/v1/rooms/${privateRoom.body.id}`)
      .set('Authorization', `Bearer ${memberToken}`).expect(200);

    await request(server).get(`/api/v1/rooms/${privateRoom.body.id}/members`)
      .set('Authorization', `Bearer ${memberToken}`).expect(200);

    await request(server).get(`/api/v1/rooms/${privateRoom.body.id}/invites`)
      .set('Authorization', `Bearer ${memberToken}`).expect(403);

    const revocable = await request(server).post(`/api/v1/rooms/${privateRoom.body.id}/invites`)
      .set('Authorization', `Bearer ${hostToken}`).send({ maxUses: 5 }).expect(201);

    await request(server).get(`/api/v1/rooms/${privateRoom.body.id}/invites`)
      .set('Authorization', `Bearer ${hostToken}`).expect(200)
      .expect(({ body }) => expect(body).toHaveLength(2));
    await request(server).delete(`/api/v1/rooms/${privateRoom.body.id}/invites/${revocable.body.id}`)
      .set('Authorization', `Bearer ${hostToken}`).expect(200);
    await request(server).post('/api/v1/rooms/invites/accept')
      .set('Authorization', `Bearer ${thirdMemberToken}`).send({ token: revocable.body.token }).expect(404);

    await request(server).delete(`/api/v1/rooms/${roomId}`)
      .set('Authorization', `Bearer ${memberToken}`).expect(403);
    await request(server).delete(`/api/v1/rooms/${roomId}`)
      .set('Authorization', `Bearer ${hostToken}`).expect(200);
  });
});
