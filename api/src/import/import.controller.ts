import {
  Body,
  HttpCode,
  HttpStatus,
  Post,
  UploadedFile,
  UseFilters,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiConsumes,
} from '@nestjs/swagger';
import { AdminController } from '../auth/editor.guard.js';
import { ApiErrorsDto } from '../common/api-error.dto.js';
import { fileTooBigFilter } from '../common/file-too-big.filter.js';
import {
  ImportErrorsDto,
  ImportPreviewDto,
  ImportResultDto,
} from './import.dto.js';
import { type ImportFile, ImportService } from './import.service.js';

const limits = { fileSize: 2 * 1024 * 1024, files: 1 };

@AdminController('import')
@UseFilters(fileTooBigFilter({ code: 'FILE_TOO_BIG' }))
export class ImportController {
  constructor(private readonly service: ImportService) {}

  /** Saves nothing, only shows what the file would change. */
  @Post('preview')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('file', { limits }))
  @ApiConsumes('multipart/form-data')
  @ApiBadRequestResponse({ type: ImportErrorsDto })
  preview(@UploadedFile() file?: ImportFile): Promise<ImportPreviewDto> {
    return this.service.preview(file);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('file', { limits }))
  @ApiConsumes('multipart/form-data')
  @ApiBadRequestResponse({ type: ImportErrorsDto })
  @ApiConflictResponse({ type: ApiErrorsDto })
  save(
    @Body() form: { fingerprint?: unknown },
    @UploadedFile() file?: ImportFile,
  ): Promise<ImportResultDto> {
    return this.service.save(form.fingerprint, file);
  }
}
