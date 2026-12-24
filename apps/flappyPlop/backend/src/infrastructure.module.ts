import { Global, Module } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AuthGuard } from './auth/auth.guard';
import { AuthService } from './auth/auth.service';
import { PlayerRepository } from './database/contracts';
import { MemoryRepository } from './database/memory.repository';
import { PostgresRepository } from './database/postgres.repository';

const testing = process.env.NODE_ENV === 'test' && process.env.FLAPPY_TEST_SERVER === 'true';

@Global()
@Module({
  providers: [
    ...(testing ? [{ provide: PlayerRepository, useClass: MemoryRepository }] : [
      {
        provide: DataSource,
        useFactory: async () => {
          if (!process.env.DATABASE_URL) throw new Error('DATABASE_CONFIGURATION_REQUIRED');
          const source = new DataSource({ type: 'postgres', url: process.env.DATABASE_URL, ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: true } : false, entities: [], synchronize: false, migrationsRun: false, logging: false, extra: { max: 10, connectionTimeoutMillis: 5000, statement_timeout: 10000 } });
          return source.initialize();
        },
      },
      { provide: PlayerRepository, useClass: PostgresRepository },
    ]),
    AuthService,
    AuthGuard,
  ],
  exports: [PlayerRepository, AuthService, AuthGuard],
})
export class InfrastructureModule {}
