import { Module } from '@nestjs/common';
import { AdminCoversController } from './admin-covers.controller.js';
import { CoverFiles } from './cover-files.js';
import { CoversController } from './covers.controller.js';
import { CoversRepository } from './covers.repository.js';
import { CoversService } from './covers.service.js';

@Module({
  controllers: [CoversController, AdminCoversController],
  providers: [CoversService, CoversRepository, CoverFiles],
  exports: [CoverFiles],
})
export class CoversModule {}
