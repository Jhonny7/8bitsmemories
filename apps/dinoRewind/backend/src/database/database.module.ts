import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: "postgres" as const,
        url: config.getOrThrow<string>("DATABASE_URL"),
        ssl: config.get<string>("DATABASE_SSL") === "true"
          ? { rejectUnauthorized: true }
          : false,
        entities: [],
        synchronize: false,
        migrationsRun: false,
        logging: false,
        retryAttempts: 1,
        extra: {
          max: 10,
          connectionTimeoutMillis: 5000,
          statement_timeout: 10000,
        },
      }),
    }),
  ],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}
