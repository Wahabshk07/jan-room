import { Injectable } from '@nestjs/common';

const BUCKETS = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000];

type Sample = { count: number; sum: number; buckets: number[] };

@Injectable()
export class MetricsService {
  private readonly requests = new Map<string, Sample>();
  private readonly sockets = new Map<string, number>();

  recordHttp(method: string, route: string, status: number, durationMs: number) {
    const key = [method, route, status].join('|');
    const sample = this.requests.get(key) ?? { count: 0, sum: 0, buckets: BUCKETS.map(() => 0) };
    sample.count++;
    sample.sum += durationMs;
    BUCKETS.forEach((limit, index) => { if (durationMs <= limit) sample.buckets[index]++; });
    this.requests.set(key, sample);
  }

  recordSocket(event: string) {
    this.sockets.set(event, (this.sockets.get(event) ?? 0) + 1);
  }

  render() {
    const lines = [
      '# HELP jam_room_http_requests_total Completed HTTP requests.',
      '# TYPE jam_room_http_requests_total counter',
      '# HELP jam_room_http_request_duration_ms HTTP request duration in milliseconds.',
      '# TYPE jam_room_http_request_duration_ms histogram',
    ];
    for (const [key, sample] of this.requests) {
      const [method, route, status] = key.split('|');
      const labels = `method="${method}",route="${route}",status="${status}"`;
      lines.push(`jam_room_http_requests_total{${labels}} ${sample.count}`);
      BUCKETS.forEach((limit, index) => lines.push(`jam_room_http_request_duration_ms_bucket{${labels},le="${limit}"} ${sample.buckets[index]}`));
      lines.push(`jam_room_http_request_duration_ms_bucket{${labels},le="+Inf"} ${sample.count}`);
      lines.push(`jam_room_http_request_duration_ms_sum{${labels}} ${sample.sum.toFixed(2)}`);
      lines.push(`jam_room_http_request_duration_ms_count{${labels}} ${sample.count}`);
    }
    lines.push('# HELP jam_room_socket_events_total Socket events handled by this API process.', '# TYPE jam_room_socket_events_total counter');
    for (const [event, count] of this.sockets) lines.push(`jam_room_socket_events_total{event="${event}"} ${count}`);
    const memory = process.memoryUsage();
    lines.push(
      '# HELP jam_room_process_uptime_seconds API process uptime.',
      '# TYPE jam_room_process_uptime_seconds gauge',
      `jam_room_process_uptime_seconds ${process.uptime().toFixed(2)}`,
      '# HELP jam_room_process_resident_memory_bytes Resident memory in bytes.',
      '# TYPE jam_room_process_resident_memory_bytes gauge',
      `jam_room_process_resident_memory_bytes ${memory.rss}`,
      `jam_room_process_heap_used_bytes ${memory.heapUsed}`,
    );
    return `${lines.join('\n')}\n`;
  }
}
