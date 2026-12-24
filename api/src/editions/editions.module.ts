import { Module } from '@nestjs/common';
import { CoversModule } from '../covers/covers.module.js';
import { RatingsModule } from '../ratings/ratings.module.js';
import { AdminEditionsController } from './admin-editions.controller.js';
import { AdminEditionsRepository } from './admin-editions.repository.js';
import { AdminEditionsService } from './admin-editions.service.js';
import { AdminWorksController } from './admin-works.controller.js';
import { EditionsController } from './editions.controller.js';
import { EditionsRepository } from './editions.repository.js';
import { EditionsService } from './editions.service.js';

@Module({
  imports: [CoversModule, RatingsModule],
  controllers: [
    EditionsController,
    AdminEditionsController,
    AdminWorksController,
  ],
  providers: [
    EditionsService,
    EditionsRepository,
    AdminEditionsService,
    AdminEditionsRepository,
  ],
})
export class EditionsModule {}
