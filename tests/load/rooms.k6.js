import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

const failures = new Rate('jam_room_failures');
const roomListLatency = new Trend('room_list_latency', true);
const baseUrl = (__ENV.BASE_URL || 'http://127.0.0.1:4000').replace(/\/$/, '');
const token = __ENV.ACCESS_TOKEN;
const roomId = __ENV.ROOM_ID;

export const options = {
  scenarios: {
    room_discovery: {
      executor: 'ramping-arrival-rate',
      startRate: Number(__ENV.START_RPS || 5),
      timeUnit: '1s',
      preAllocatedVUs: Number(__ENV.PREALLOCATED_VUS || 20),
      maxVUs: Number(__ENV.MAX_VUS || 100),
      stages: [
        { target: Number(__ENV.TARGET_RPS || 25), duration: __ENV.RAMP_DURATION || '1m' },
        { target: Number(__ENV.TARGET_RPS || 25), duration: __ENV.HOLD_DURATION || '2m' },
        { target: 0, duration: '30s' },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500', 'p(99)<1000'],
    room_list_latency: ['p(95)<500'],
    jam_room_failures: ['rate<0.01'],
  },
};

export function setup() {
  const response = http.get(`${baseUrl}/api/v1/health`);
  check(response, { 'API liveness is 200': (r) => r.status === 200 });
  if (response.status !== 200) throw new Error(`API is not healthy: ${response.status}`);
}

export default function () {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const response = http.get(`${baseUrl}/api/v1/rooms?limit=12`, { headers, tags: { endpoint: 'public_room_discovery' } });
  roomListLatency.add(response.timings.duration);
  const ok = check(response, {
    'room discovery returns 200': (r) => r.status === 200,
    'room discovery returns JSON': (r) => (r.headers['Content-Type'] || '').includes('application/json'),
  });
  failures.add(!ok);

  if (token && roomId && (__VU + __ITER) % 120 === 0) {
    const chat = http.get(`${baseUrl}/api/v1/rooms/${roomId}/messages`, {
      headers: { Authorization: `Bearer ${token}` },
      tags: { endpoint: 'room_chat_history' },
    });
    const chatOk = check(chat, { 'room chat history returns 200': (r) => r.status === 200 });
    failures.add(!chatOk);
  }
  sleep(0.2);
}

export function teardown() {
  const response = http.get(`${baseUrl}/api/v1/health/ready`);
  check(response, { 'dependencies remain ready after load': (r) => r.status === 200 });
}
