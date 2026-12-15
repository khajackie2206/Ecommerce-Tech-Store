import { ClassSerializerInterceptor, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import pg from 'pg';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { BrandsModule } from './brands/brands.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { ProductsModule } from './products/products.module.js';
import { UsersModule } from './users/users.module.js';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { SqlExceptionFilter } from './common/filters/sql-exception.filter.js';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js';
import { UploadsModule } from './uploads/uploads.module.js';
import { BannersModule } from './banners/banners.module.js';
import { SettingsModule } from './settings/settings.module.js';
import { ChatModule } from './chat/chat.module.js';
import { AuthModule } from './auth/auth.module.js';
import { AuthGuard } from './auth/guards/auth.guard.js';
import { RolesGuard } from './auth/guards/roles.guard.js';
import { OrdersModule } from './orders/orders.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { AddressesModule } from './addresses/addresses.module.js';

@Module({
  imports: [
    // Load environment variables once and make ConfigService available everywhere.
    // Locally the single .env file lives in the repo root (one level above server/).
    // Inside Docker, variables come from docker-compose instead of a file.
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../.env'],
    }),

    // PostgreSQL connection, built from the config above.
    // On Vercel, the Neon integration sets DATABASE_URL (it already contains
    // user, password, host and sslmode=require). Locally, the DB_* values are used.
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        // Hand TypeORM the driver instead of letting it require('pg') at runtime:
        // Vercel only bundles packages it sees imported, so without this the
        // deployed API fails with "Postgres package has not been found installed".
        driver: pg,
        // Give up on a connection attempt after 10 s instead of waiting forever,
        // so an unreachable database shows up as an error in the logs
        connectTimeoutMS: 10_000,
        // Locally, keep retrying while the database container starts. On Vercel
        // (which sets VERCEL=1) a request can't wait that long: fail fast and log why.
        retryAttempts: config.get('VERCEL') ? 1 : 9,
        ...(config.get<string>('DATABASE_URL')
          ? { url: config.get<string>('DATABASE_URL') }
          : {
              host: config.getOrThrow<string>('DB_HOST'),
              port: Number(config.get('DB_PORT', 5432)),
              username: config.getOrThrow<string>('DB_USERNAME'),
              password: config.getOrThrow<string>('DB_PASSWORD'),
              database: config.getOrThrow<string>('DB_NAME'),
            }),
        // Register every entity listed in TypeOrmModule.forFeature() automatically
        autoLoadEntities: true,
        // Create/alter tables to match entities on startup. Local learning only:
        // it can drop columns and lose data. Production uses migrations instead.
        synchronize: config.get('DB_SYNCHRONIZE') === 'true',
        // DB_LOGGING=true prints every SQL query TypeORM sends (handy while learning)
        logging: config.get('DB_LOGGING') === 'true',
      }),
    }),
    BrandsModule,
    CategoriesModule,
    ProductsModule,
    UsersModule,
    AuthModule,
    OrdersModule,
    AddressesModule,
    ReportsModule,
    UploadsModule,
    BannersModule,
    SettingsModule,
    ChatModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_FILTER,
      useClass: SqlExceptionFilter,
    },
    // Every HttpException, in Vietnamese or English (Accept-Language)
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
    // App-wide interceptor: runs class-transformer on every response,
    // so fields marked @Exclude() (passwordHash) never leave the server
    { provide: APP_INTERCEPTOR, useClass: ClassSerializerInterceptor },
    // App-wide guard: every route needs a valid token unless marked @Public()
    { provide: APP_GUARD, useClass: AuthGuard },
    // Runs after AuthGuard (guards run in the order they are listed): checks @Roles()
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
