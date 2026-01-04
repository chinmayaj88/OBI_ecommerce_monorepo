import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { CommonModule } from './common/common.module';
import { typeOrmConfig } from './config/typeorm.config';
import { redisConfig } from './config/redis.config';
import Redis from 'ioredis';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRoot(typeOrmConfig),
    ThrottlerModule.forRootAsync({
      useFactory: () => {
        const redis = new Redis({
          host: redisConfig.host,
          port: redisConfig.port,
          password: redisConfig.password,
          db: redisConfig.db,
          retryStrategy: redisConfig.retryStrategy,
          maxRetriesPerRequest: redisConfig.maxRetriesPerRequest,
          enableReadyCheck: redisConfig.enableReadyCheck,
          enableOfflineQueue: redisConfig.enableOfflineQueue,
        });

        return {
          throttlers: [
            {
              ttl: 60000, // 1 minute
              limit: 100, // 100 requests per minute
            },
          ],
          storage: {
            async increment(key: string, ttl: number) {
              const count = await redis.incr(key);
              if (count === 1) {
                await redis.expire(key, Math.ceil(ttl / 1000));
              }
              const ttlSeconds = Math.ceil(ttl / 1000);
              const remainingTtl = await redis.ttl(key);
              return {
                totalHits: count,
                timeToExpire: remainingTtl > 0 ? remainingTtl * 1000 : ttl,
                isBlocked: false,
                timeToBlockExpire: 0,
              };
            },
            async decrement(key: string) {
              await redis.decr(key);
            },
            async reset(key: string) {
              await redis.del(key);
            },
          },
        };
      },
    }),
    CommonModule,
    AuthModule,
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
