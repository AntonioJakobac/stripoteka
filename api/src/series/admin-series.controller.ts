import {
  Body,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
} from '@nestjs/swagger';
import { type SeriesForm, seriesSchema } from '@stripoteka/schemas';
import { AdminController } from '../auth/editor.guard.js';
import { ApiErrorsDto } from '../common/api-error.dto.js';
import { IdPipe } from '../common/id.pipe.js';
import { AdminSeriesDto, AdminSeriesListItemDto } from './admin-series.dto.js';
import { AdminSeriesService } from './admin-series.service.js';

@AdminController('series')
export class AdminSeriesController {
  constructor(private readonly series: AdminSeriesService) {}

  @Get()
  findAll(): Promise<AdminSeriesListItemDto[]> {
    return this.series.findAll();
  }

  @Get(':id')
  @ApiNotFoundResponse()
  findOne(@Param('id', IdPipe) id: number): Promise<AdminSeriesDto> {
    return this.series.findOne(id);
  }

  @Post()
  @ApiBadRequestResponse({ type: ApiErrorsDto })
  @ApiConflictResponse({ type: ApiErrorsDto })
  create(
    @Body({ schema: seriesSchema }) form: SeriesForm,
  ): Promise<AdminSeriesDto> {
    return this.series.create(form);
  }

  @Put(':id')
  @ApiBadRequestResponse({ type: ApiErrorsDto })
  @ApiNotFoundResponse()
  @ApiConflictResponse({ type: ApiErrorsDto })
  update(
    @Param('id', IdPipe) id: number,
    @Body({ schema: seriesSchema }) form: SeriesForm,
  ): Promise<AdminSeriesDto> {
    return this.series.update(id, form);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNotFoundResponse()
  @ApiConflictResponse({ type: ApiErrorsDto })
  delete(@Param('id', IdPipe) id: number): Promise<void> {
    return this.series.delete(id);
  }
}
