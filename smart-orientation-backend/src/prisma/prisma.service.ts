import { Injectable, OnModuleInit, BeforeApplicationShutdown, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, BeforeApplicationShutdown {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    await this.$connect();
  }

  async beforeApplicationShutdown(signal?: string) {
    this.logger.warn(`Shutting down Prisma (signal: ${signal})`);
    await this.$disconnect();
  }
}
