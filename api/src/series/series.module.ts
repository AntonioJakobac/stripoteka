import { Module } from '@nestjs/common';
import { AdminSeriesController } from './admin-series.controller.js';
import { AdminSeriesRepository } from './admin-series.repository.js';
import { AdminSeriesService } from './admin-series.service.js';
import { SeriesController } from './series.controller.js';
import { SeriesRepository } from './series.repository.js';
import { SeriesService } from './series.service.js';

@Module({
  controllers: [SeriesController, AdminSeriesController],
  providers: [
    SeriesService,
    SeriesRepository,
    AdminSeriesService,
    AdminSeriesRepository,
  ],
})
export class SeriesModule {}
