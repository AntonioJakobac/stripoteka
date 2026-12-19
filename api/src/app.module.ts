import { Module } from '@nestjs/common';
import { EditionsModule } from './editions/editions.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { PublishersModule } from './publishers/publishers.module.js';
import { SeriesModule } from './series/series.module.js';

@Module({
  imports: [PrismaModule, PublishersModule, SeriesModule, EditionsModule],
})
export class AppModule {}
