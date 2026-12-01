export function getAllowedOrigins(): string[] {
  const raw = process.env.CORS_ORIGINS?.trim() || process.env.WEB_URL || 'http://localhost:3000';
  return [...new Set(raw.split(',').map((origin) => origin.trim()).filter(Boolean))];
}

export function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true;
  return getAllowedOrigins().includes(origin);
}
