import http from 'k6/http';
import { check } from 'k6';
import { Rate, Trend } from 'k6/metrics';

const failures = new Rate('jam_room_failures');
const roomListLatency = new Trend('room_list_latency', true);
const chatHistoryLatency = new Trend('room_chat_history_latency', true);
const baseUrl = (__ENV.BASE_URL || 'http://127.0.0.1:4000').replace(/\/$/, '');
const token = __ENV.ACCESS_TOKEN;
const roomId = __ENV.ROOM_ID;
const profile = __ENV.PROFILE || 'baseline';
const profileDefaults = {
  smoke: { start: 1, target: 5 },
  baseline: { start: 5, target: 25 },
  stress: { start: 25, target: 100 },
};
const selectedProfile = profileDefaults[profile] || profileDefaults.baseline;
const targetRps = Number(__ENV.TARGET_RPS || selectedProfile.target);

export const options = {
  scenarios: {
    room_discovery: {
      executor: 'ramping-arrival-rate',
      startRate: Number(__ENV.START_RPS || selectedProfile.start),
      timeUnit: '1s',
      preAllocatedVUs: Number(__ENV.PREALLOCATED_VUS || 50),
      maxVUs: Number(__ENV.MAX_VUS || 200),
      stages: [
        { target: targetRps, duration: __ENV.RAMP_DURATION || '1m' },
        { target: targetRps, duration: __ENV.HOLD_DURATION || '2m' },
        { target: 0, duration: '30s' },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500', 'p(99)<1000'],
    'http_req_duration{endpoint:public_room_discovery}': ['p(95)<500'],
    room_list_latency: ['p(95)<500'],
    jam_room_failures: ['rate<0.01'],
    dropped_iterations: ['count==0'],
  },
};

export function setup() {
  const response = http.get(`${baseUrl}/api/v1/health`, { tags: { endpoint: 'health_liveness' } });
  check(response, { 'API liveness is 200': (r) => r.status === 200 });
  if (response.status !== 200) throw new Error(`API is not healthy: ${response.status}`);
}

export default function () {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const response = http.get(`${baseUrl}/api/v1/rooms?limit=12`, {
    headers,
    tags: { endpoint: 'public_room_discovery' },
  });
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
    chatHistoryLatency.add(chat.timings.duration);
    const chatOk = check(chat, { 'room chat history returns 200': (r) => r.status === 200 });
    failures.add(!chatOk);
  }
}

export function teardown() {
  const response = http.get(`${baseUrl}/api/v1/health/ready`, { tags: { endpoint: 'health_readiness' } });
  check(response, { 'dependencies remain ready after load': (r) => r.status === 200 });
}
