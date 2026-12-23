import { Controller, Delete, Get, Param, Put } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiParam,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UserId } from '../auth/user-id.js';
import { IdPipe } from '../common/id.pipe.js';
import { Shelf } from '../generated/prisma/enums.js';
import { ShelfPipe, SHELVES } from './shelf.pipe.js';
import { DatedShelvesDto, EditionShelvesDto } from './shelves.dto.js';
import { ShelvesService } from './shelves.service.js';

@Controller('me/shelves')
@ApiUnauthorizedResponse()
@ApiNotFoundResponse()
export class ShelvesController {
  constructor(private readonly shelves: ShelvesService) {}

  @Get('editions/:id')
  findEdition(
    @UserId() userId: number,
    @Param('id', IdPipe) id: number,
  ): Promise<DatedShelvesDto> {
    return this.shelves.findEdition(userId, id);
  }

  @Get('series/:id')
  findSeries(
    @UserId() userId: number,
    @Param('id', IdPipe) id: number,
  ): Promise<EditionShelvesDto[]> {
    return this.shelves.findSeries(userId, id);
  }

  @Put(':shelf/:editionId')
  @ApiParam({ name: 'shelf', enum: Object.keys(SHELVES) })
  add(
    @UserId() userId: number,
    @Param('shelf', ShelfPipe) shelf: Shelf,
    @Param('editionId', IdPipe) editionId: number,
  ): Promise<DatedShelvesDto> {
    return this.shelves.add(userId, editionId, shelf);
  }

  @Delete(':shelf/:editionId')
  @ApiParam({ name: 'shelf', enum: Object.keys(SHELVES) })
  remove(
    @UserId() userId: number,
    @Param('shelf', ShelfPipe) shelf: Shelf,
    @Param('editionId', IdPipe) editionId: number,
  ): Promise<DatedShelvesDto> {
    return this.shelves.remove(userId, editionId, shelf);
  }
}
