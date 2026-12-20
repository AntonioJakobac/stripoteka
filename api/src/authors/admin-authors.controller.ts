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
import { type AuthorForm, authorSchema } from '@stripoteka/schemas';
import { AdminController } from '../auth/editor.guard.js';
import { ApiErrorsDto } from '../common/api-error.dto.js';
import { IdPipe } from '../common/id.pipe.js';
import { SearchPipe } from '../common/search.pipe.js';
import { AdminAuthorDto } from './admin-authors.dto.js';
import { AdminAuthorsService } from './admin-authors.service.js';

@AdminController('authors')
export class AdminAuthorsController {
  constructor(private readonly authors: AdminAuthorsService) {}

  @Get()
  @ApiQuery({ name: 'q', required: false })
  findAll(@Query('q', SearchPipe) search: string): Promise<AdminAuthorDto[]> {
    return this.authors.findAll(search);
  }

  @Get(':id')
  @ApiNotFoundResponse()
  findOne(@Param('id', IdPipe) id: number): Promise<AdminAuthorDto> {
    return this.authors.findOne(id);
  }

  @Post()
  @ApiBadRequestResponse({ type: ApiErrorsDto })
  @ApiConflictResponse({ type: ApiErrorsDto })
  create(
    @Body({ schema: authorSchema }) form: AuthorForm,
  ): Promise<AdminAuthorDto> {
    return this.authors.create(form);
  }

  @Put(':id')
  @ApiBadRequestResponse({ type: ApiErrorsDto })
  @ApiNotFoundResponse()
  @ApiConflictResponse({ type: ApiErrorsDto })
  update(
    @Param('id', IdPipe) id: number,
    @Body({ schema: authorSchema }) form: AuthorForm,
  ): Promise<AdminAuthorDto> {
    return this.authors.update(id, form);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNotFoundResponse()
  @ApiConflictResponse({ type: ApiErrorsDto })
  delete(@Param('id', IdPipe) id: number): Promise<void> {
    return this.authors.delete(id);
  }
}
