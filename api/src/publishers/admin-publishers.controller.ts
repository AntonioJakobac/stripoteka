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
import { type PublisherForm, publisherSchema } from '@stripoteka/schemas';
import { AdminController } from '../auth/editor.guard.js';
import { ApiErrorsDto } from '../common/api-error.dto.js';
import { IdPipe } from '../common/id.pipe.js';
import {
  AdminPublisherDto,
  AdminPublisherListItemDto,
} from './admin-publishers.dto.js';
import { AdminPublishersService } from './admin-publishers.service.js';

@AdminController('publishers')
export class AdminPublishersController {
  constructor(private readonly publishers: AdminPublishersService) {}

  @Get()
  findAll(): Promise<AdminPublisherListItemDto[]> {
    return this.publishers.findAll();
  }

  @Get(':id')
  @ApiNotFoundResponse()
  findOne(@Param('id', IdPipe) id: number): Promise<AdminPublisherDto> {
    return this.publishers.findOne(id);
  }

  @Post()
  @ApiBadRequestResponse({ type: ApiErrorsDto })
  @ApiConflictResponse({ type: ApiErrorsDto })
  create(
    @Body({ schema: publisherSchema }) form: PublisherForm,
  ): Promise<AdminPublisherDto> {
    return this.publishers.create(form);
  }

  @Put(':id')
  @ApiBadRequestResponse({ type: ApiErrorsDto })
  @ApiNotFoundResponse()
  @ApiConflictResponse({ type: ApiErrorsDto })
  update(
    @Param('id', IdPipe) id: number,
    @Body({ schema: publisherSchema }) form: PublisherForm,
  ): Promise<AdminPublisherDto> {
    return this.publishers.update(id, form);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNotFoundResponse()
  @ApiConflictResponse({ type: ApiErrorsDto })
  delete(@Param('id', IdPipe) id: number): Promise<void> {
    return this.publishers.delete(id);
  }
}
