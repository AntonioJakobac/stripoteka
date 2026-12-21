import {
  Body,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  Res,
  UploadedFile,
  UseFilters,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiConsumes,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiProduces,
} from '@nestjs/swagger';
import { type CoverForm, coverSchema } from '@stripoteka/schemas';
import type { Response } from 'express';
import { AdminController } from '../auth/editor.guard.js';
import { ApiErrorsDto } from '../common/api-error.dto.js';
import { fileTooBigFilter } from '../common/file-too-big.filter.js';
import { IdPipe } from '../common/id.pipe.js';
import { AdminCoverDto } from './covers.dto.js';
import { CoversService } from './covers.service.js';

const MAX_BYTES = 10 * 1024 * 1024;

@AdminController('editions/:id/cover')
export class AdminCoversController {
  constructor(private readonly covers: CoversService) {}

  /** The medium image, also when visitors may not see it. */
  @Get()
  @ApiProduces('image/webp')
  @ApiOkResponse({ schema: { type: 'string', format: 'binary' } })
  @ApiNotFoundResponse()
  findOne(@Param('id', IdPipe) id: number, @Res() response: Response) {
    return this.covers.sendToEditor(id, response);
  }

  @Put()
  @UseInterceptors(
    FileInterceptor('image', { limits: { fileSize: MAX_BYTES, files: 1 } }),
  )
  @UseFilters(fileTooBigFilter({ field: 'image', code: 'IMAGE_TOO_BIG' }))
  @ApiConsumes('multipart/form-data')
  @ApiBadRequestResponse({ type: ApiErrorsDto })
  @ApiNotFoundResponse()
  @ApiConflictResponse({ type: ApiErrorsDto })
  save(
    @Param('id', IdPipe) id: number,
    @Body({ schema: coverSchema }) form: CoverForm,
    @UploadedFile() image?: { buffer: Buffer },
  ): Promise<AdminCoverDto> {
    return this.covers.save(id, form, image?.buffer);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNotFoundResponse()
  remove(@Param('id', IdPipe) id: number) {
    return this.covers.remove(id);
  }
}
