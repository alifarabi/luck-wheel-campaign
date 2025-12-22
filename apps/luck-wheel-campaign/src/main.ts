import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import {
  CorrelationIdMiddleware,
  CorrelationIdService,
  HttpLoggingInterceptor,
} from '@app/observability';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors();

  const correlation = app.get(CorrelationIdService);
  const correlationMiddleware = new CorrelationIdMiddleware(correlation);
  app.use(correlationMiddleware.use.bind(correlationMiddleware));
  app.useGlobalInterceptors(new HttpLoggingInterceptor(correlation));

  // Enable DTO validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strip properties that don't have decorators
      forbidNonWhitelisted: true, // Throw error if non-whitelisted properties exist
      transform: true, // Automatically transform payloads to DTO instances
      transformOptions: {
        enableImplicitConversion: true, // Automatically convert types
      },
    }),
  );

  // Swagger configuration
  const config = new DocumentBuilder()
    .setTitle('Luck Wheel Campaign API')
    .setDescription('API Gateway for Luck Wheel Campaign microservices')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.GATEWAY_PORT ?? 3000;
  await app.listen(port);

  app.getLogger().log(`API Gateway listening on port ${port}`);
  app
    .getLogger()
    .log(`Swagger documentation available at http://localhost:${port}/api/docs`);
  app
    .getLogger()
    .log(`Environment: ${process.env.NODE_ENV || 'development'}`);
}

bootstrap().catch((err) => {
  // Fallback to console if logger is not yet available
  // eslint-disable-next-line no-console
  console.error('Bootstrap error:', err);
  process.exit(1);
});
