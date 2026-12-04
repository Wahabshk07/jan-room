import { MetricsService } from './metrics.service';

describe('MetricsService', () => {
  it('records bounded HTTP route labels and histogram buckets', () => {
    const metrics = new MetricsService();
    metrics.recordHttp('GET', '/rooms/:roomId', 200, 42);
    metrics.recordHttp('GET', '/rooms/:roomId', 200, 120);

    expect(metrics.render()).toContain('jam_room_http_requests_total{method="GET",route="/rooms/:roomId",status="200"} 2');
    expect(metrics.render()).toContain('jam_room_http_request_duration_ms_bucket{method="GET",route="/rooms/:roomId",status="200",le="50"} 1');
  });

  it('counts socket events without recording payloads or user identifiers', () => {
    const metrics = new MetricsService();
    metrics.recordSocket('playback:command');
    expect(metrics.render()).toContain('jam_room_socket_events_total{event="playback:command"} 1');
  });
});
