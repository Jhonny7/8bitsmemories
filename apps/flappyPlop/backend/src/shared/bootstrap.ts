import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { json } from 'express';
import { AppModule } from '../app.module';
import { ApiExceptionFilter } from './api-exception.filter';

export async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  app.getHttpAdapter().getInstance().set('trust proxy', 'loopback');
  app.use(json({ limit: '32kb' }));
  app.setGlobalPrefix('api');
  const origins = String(process.env.ALLOWED_ORIGINS || '').split(',').map((v) => v.trim()).filter(Boolean);
  if (origins.includes('*')) throw new Error('CORS_WILDCARD_FORBIDDEN');
  if (origins.length) app.enableCors({ origin: origins, credentials: false });
  app.use((request: { ip?: string; path: string }, response: { setHeader: (key: string, value: string) => void; status: (status: number) => { json: (body: unknown) => void } }, next: () => void) => {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    if (!limiter(request.ip || 'unknown', request.path.includes('/auth/') ? 'auth' : 'api')) {
      response.status(429).json({ error: { code: 'RATE_LIMITED' } });
      return;
    }
    next();
  });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: false }));
  app.useGlobalFilters(new ApiExceptionFilter());
  const testing = process.env.NODE_ENV === 'test' && process.env.FLAPPY_TEST_SERVER === 'true';
  await app.listen(Number(process.env.PORT || 8115), testing ? '127.0.0.1' : '0.0.0.0');
  app.enableShutdownHooks();
  return app;
}

const requests = new Map<string, { count: number; expiresAt: number }>();
function limiter(ip: string, group: string) {
  const now = Date.now();
  if (requests.size > 10000) for (const [key, record] of requests) if (record.expiresAt <= now) requests.delete(key);
  const key = `${ip}:${group}`;
  const record = requests.get(key);
  if (!record || record.expiresAt <= now) {
    requests.set(key, { count: 1, expiresAt: now + 60000 });
    return true;
  }
  return ++record.count <= (group === 'auth' ? 90 : 600);
}
