import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { ENV } from './config/env.js';
import type { Env } from './config/env.schema.js';

const app = await NestFactory.create(AppModule, { bufferLogs: true, rawBody: true });
const env = app.get<Env>(ENV);

app.use(helmet());
app.use(cookieParser());
app.setGlobalPrefix('api');
app.enableShutdownHooks();

await app.listen(env.PORT, '0.0.0.0');
Logger.log(`Listening on :${env.PORT} in ${env.NODE_ENV}`, 'Bootstrap');
