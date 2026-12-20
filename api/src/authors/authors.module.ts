import { Module } from '@nestjs/common';
import { AdminAuthorsController } from './admin-authors.controller.js';
import { AdminAuthorsRepository } from './admin-authors.repository.js';
import { AdminAuthorsService } from './admin-authors.service.js';

@Module({
  controllers: [AdminAuthorsController],
  providers: [AdminAuthorsService, AdminAuthorsRepository],
})
export class AuthorsModule {}
