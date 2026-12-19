import { Module } from '@nestjs/common';
import { PublishersController } from './publishers.controller.js';
import { PublishersRepository } from './publishers.repository.js';
import { PublishersService } from './publishers.service.js';

@Module({
  controllers: [PublishersController],
  providers: [PublishersService, PublishersRepository],
})
export class PublishersModule {}
