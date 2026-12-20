import { Module } from '@nestjs/common';
import { AdminPublishersController } from './admin-publishers.controller.js';
import { AdminPublishersService } from './admin-publishers.service.js';
import { PublishersController } from './publishers.controller.js';
import { PublishersRepository } from './publishers.repository.js';
import { PublishersService } from './publishers.service.js';

@Module({
  controllers: [PublishersController, AdminPublishersController],
  providers: [PublishersService, AdminPublishersService, PublishersRepository],
})
export class PublishersModule {}
