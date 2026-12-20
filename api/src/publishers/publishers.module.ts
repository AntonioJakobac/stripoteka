import { Module } from '@nestjs/common';
import { AdminPublishersController } from './admin-publishers.controller.js';
import { AdminPublishersRepository } from './admin-publishers.repository.js';
import { AdminPublishersService } from './admin-publishers.service.js';
import { PublishersController } from './publishers.controller.js';
import { PublishersRepository } from './publishers.repository.js';
import { PublishersService } from './publishers.service.js';

@Module({
  controllers: [PublishersController, AdminPublishersController],
  providers: [
    PublishersService,
    PublishersRepository,
    AdminPublishersService,
    AdminPublishersRepository,
  ],
})
export class PublishersModule {}
