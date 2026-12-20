import {
  Body,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiQuery,
} from '@nestjs/swagger';
import {
  type EditionForm,
  editionSchema,
  type NewEditionForm,
  newEditionSchema,
} from '@stripoteka/schemas';
import { AdminController } from '../auth/editor.guard.js';
import { ApiErrorsDto } from '../common/api-error.dto.js';
import { IdPipe } from '../common/id.pipe.js';
import { PagePipe } from '../common/page.pipe.js';
import { SearchPipe } from '../common/search.pipe.js';
import { AdminEditionDto, AdminEditionPageDto } from './admin-editions.dto.js';
import { AdminEditionsService } from './admin-editions.service.js';

@AdminController('editions')
export class AdminEditionsController {
  constructor(private readonly editions: AdminEditionsService) {}

  @Get()
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'page', required: false })
  findPage(
    @Query('q', SearchPipe) search: string,
    @Query('page', PagePipe) page: number,
  ): Promise<AdminEditionPageDto> {
    return this.editions.findPage(search, page);
  }

  @Get(':id')
  @ApiNotFoundResponse()
  findOne(@Param('id', IdPipe) id: number): Promise<AdminEditionDto> {
    return this.editions.findOne(id);
  }

  @Post()
  @ApiBadRequestResponse({ type: ApiErrorsDto })
  @ApiConflictResponse({ type: ApiErrorsDto })
  create(
    @Body({ schema: newEditionSchema }) form: NewEditionForm,
  ): Promise<AdminEditionDto> {
    return this.editions.create(form);
  }

  @Put(':id')
  @ApiBadRequestResponse({ type: ApiErrorsDto })
  @ApiNotFoundResponse()
  @ApiConflictResponse({ type: ApiErrorsDto })
  update(
    @Param('id', IdPipe) id: number,
    @Body({ schema: editionSchema }) form: EditionForm,
  ): Promise<AdminEditionDto> {
    return this.editions.update(id, form);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNotFoundResponse()
  @ApiConflictResponse({ type: ApiErrorsDto })
  delete(@Param('id', IdPipe) id: number): Promise<void> {
    return this.editions.delete(id);
  }
}
