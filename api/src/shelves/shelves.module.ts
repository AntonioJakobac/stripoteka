import { Module } from '@nestjs/common';
import { ProfileController } from './profile.controller.js';
import { ProfileRepository } from './profile.repository.js';
import { ProfileService } from './profile.service.js';
import { ShelvesController } from './shelves.controller.js';
import { ShelvesRepository } from './shelves.repository.js';
import { ShelvesService } from './shelves.service.js';

@Module({
  controllers: [ShelvesController, ProfileController],
  providers: [
    ShelvesService,
    ShelvesRepository,
    ProfileService,
    ProfileRepository,
  ],
})
export class ShelvesModule {}
