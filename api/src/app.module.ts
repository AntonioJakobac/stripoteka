import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { AuthorsModule } from './authors/authors.module.js';
import { CoversModule } from './covers/covers.module.js';
import { EditionsModule } from './editions/editions.module.js';
import { HomeModule } from './home/home.module.js';
import { ImportModule } from './import/import.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { PublishersModule } from './publishers/publishers.module.js';
import { RatingsModule } from './ratings/ratings.module.js';
import { SearchModule } from './search/search.module.js';
import { SeriesModule } from './series/series.module.js';
import { ShelvesModule } from './shelves/shelves.module.js';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    AuthorsModule,
    PublishersModule,
    SeriesModule,
    EditionsModule,
    CoversModule,
    ImportModule,
    SearchModule,
    ShelvesModule,
    RatingsModule,
    HomeModule,
  ],
})
export class AppModule {}
