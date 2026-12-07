import 'reflect-metadata';
import cookieParser from 'cookie-parser';
import { randomUUID } from 'node:crypto';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../app.module';
import { PrismaService } from '../database/prisma.service';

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

  it('catches up more than 100 chat messages with forward compound cursors', async () => {
    const room = await request(server).post('/api/v1/rooms')
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ name: 'Extended chat recovery', visibility: 'PUBLIC', capacity: 5 }).expect(201);
    const userId = (await request(server).get('/api/v1/auth/me').set('Authorization', `Bearer ${hostToken}`)).body.id as string;
    const roomId = room.body.id as string;
    const start = new Date('2026-12-03T10:00:00.000Z');
    await app.get(PrismaService).roomMessage.createMany({
      data: Array.from({ length: 125 }, (_, index) => ({
        roomId, userId, content: `missed-${index}`, createdAt: new Date(start.getTime() + index),
      })),
    });
    const [first] = await app.get(PrismaService).roomMessage.findMany({
      where: { roomId }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], take: 1, select: { id: true, createdAt: true },
    });
    let cursor = { after: first.createdAt.toISOString(), afterId: first.id };
    const recovered: string[] = [];
    while (cursor) {
      const page = await request(server).get(`/api/v1/rooms/${roomId}/messages`)
        .set('Authorization', `Bearer ${hostToken}`)
        .query(cursor).expect(200);
      recovered.push(...page.body.items.map((message: { id: string }) => message.id));
      cursor = page.body.nextCursor;
    }
    expect(recovered).toHaveLength(124);
    expect(new Set(recovered).size).toBe(124);
  });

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

  it('serializes concurrent queue inserts and permits only one NEXT for a playback version', async () => {
    const created = await request(server).post('/api/v1/rooms')
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ name: 'Playback race integration', visibility: 'PUBLIC', capacity: 5 }).expect(201);
    const roomId = created.body.id as string;

    const uploadTrack = async (title: string) => {
      const response = await request(server).post('/api/v1/music/uploads')
        .set('Authorization', `Bearer ${hostToken}`)
        .field('title', title)
        .field('licenseConfirmed', 'true')
        .attach('file', Buffer.from('ID3phase-three-race-test'), { filename: `${title}.mp3`, contentType: 'audio/mpeg' })
        .expect(201);
      return response.body.id as string;
    };
    const [firstTrackId, secondTrackId] = await Promise.all([
      uploadTrack('Concurrent first track'),
      uploadTrack('Concurrent second track'),
    ]);

    const inserts = await Promise.all([
      request(server).post(`/api/v1/rooms/${roomId}/queue`).set('Authorization', `Bearer ${hostToken}`).send({ trackId: firstTrackId }),
      request(server).post(`/api/v1/rooms/${roomId}/queue`).set('Authorization', `Bearer ${hostToken}`).send({ trackId: secondTrackId }),
    ]);
    expect(inserts.map(result => result.status).sort()).toEqual([201, 201]);

    const queue = await request(server).get(`/api/v1/rooms/${roomId}/queue`)
      .set('Authorization', `Bearer ${hostToken}`).expect(200);
    expect(queue.body).toHaveLength(2);
    expect(queue.body.map((item: { position: number }) => item.position).sort((a: number, b: number) => a - b)).toEqual([0, 1]);

    await request(server).post(`/api/v1/rooms/${roomId}/join`).set('Authorization', `Bearer ${memberToken}`).expect(201);
    const firstQueueItemId = queue.body[0].id as string;
    const votes = await Promise.all([
      request(server).post(`/api/v1/rooms/${roomId}/queue/${firstQueueItemId}/vote`).set('Authorization', `Bearer ${memberToken}`).send({ value: 1 }),
      request(server).post(`/api/v1/rooms/${roomId}/queue/${firstQueueItemId}/vote`).set('Authorization', `Bearer ${memberToken}`).send({ value: -1 }),
    ]);
    expect(votes.map(result => result.status)).toEqual([201, 201]);
    const votedQueue = await request(server).get(`/api/v1/rooms/${roomId}/collaborative-queue`)
      .set('Authorization', `Bearer ${memberToken}`).expect(200);
    const votedItem = votedQueue.body.find((item: { id: string }) => item.id === firstQueueItemId);
    expect(votedItem.voteCount).toBe(1);
    expect([-1, 1]).toContain(votedItem.myVote);

    const started = await request(server).post(`/api/v1/rooms/${roomId}/playback`)
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ action: 'PLAY', expectedVersion: 0 }).expect(201);
    expect(started.body.version).toBe(1);

    const nextCommands = await Promise.all([
      request(server).post(`/api/v1/rooms/${roomId}/playback`)
        .set('Authorization', `Bearer ${hostToken}`).send({ action: 'NEXT', expectedVersion: 1 }),
      request(server).post(`/api/v1/rooms/${roomId}/playback`)
        .set('Authorization', `Bearer ${hostToken}`).send({ action: 'NEXT', expectedVersion: 1 }),
    ]);
    expect(nextCommands.map(result => result.status).sort()).toEqual([201, 409]);

    const finalState = await request(server).get(`/api/v1/rooms/${roomId}/playback`)
      .set('Authorization', `Bearer ${hostToken}`).expect(200);
    expect(finalState.body.version).toBe(2);
    expect([firstTrackId, secondTrackId]).toContain(finalState.body.trackId);
    expect(finalState.body.trackId).not.toBe(started.body.trackId);

    // A late-joining member must observe the same committed playback snapshot.
    const lateJoinSnapshot = await request(server).get(`/api/v1/rooms/${roomId}/playback`)
      .set('Authorization', `Bearer ${memberToken}`).expect(200);
    expect(lateJoinSnapshot.body).toMatchObject({ trackId: finalState.body.trackId, version: finalState.body.version, status: finalState.body.status });
  });

});
