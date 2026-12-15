import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { resolve } from 'node:path';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import { setupSwagger } from './swagger.js';

async function bootstrap() {
  // NestExpressApplication: the Express flavour of the app, needed for useStaticAssets
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Global prefix and validation (shared with the e2e tests)
  configureApp(app);

  // Run shutdown hooks (e.g. close the PostgreSQL connection) on Ctrl+C or SIGTERM
  app.enableShutdownHooks();

  const config = app.get(ConfigService);

  // Uploaded product images: GET /uploads/products/<file> serves the file as is
  app.useStaticAssets(resolve(config.get('UPLOAD_DIR', 'uploads')), {
    prefix: '/uploads',
  });
  const port = config.get<number>('PORT', 3000);

  // API docs for development only: production should not advertise every endpoint
  if (config.get('NODE_ENV') !== 'production') {
    setupSwagger(app);
    Logger.log(`API docs at http://localhost:${port}/api/docs`, 'Bootstrap');
  }

  await app.listen(port);
  Logger.log(`API is running at http://localhost:${port}/api/v1`, 'Bootstrap');
}

// Not awaited at the top level on purpose: on Vercel the module must finish
// loading while app.listen() is still pending, or the function hangs until timeout.
bootstrap().catch((error: unknown) => {
  Logger.error(error, 'Bootstrap');
  process.exit(1);
});
