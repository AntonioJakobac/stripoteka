import { Controller, Get, Param, Res } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiProduces,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { CoversService } from './covers.service.js';

@Public()
@Controller('covers')
export class CoversController {
  constructor(private readonly covers: CoversService) {}

  @Get(':name')
  @ApiProduces('image/webp')
  @ApiOkResponse({ schema: { type: 'string', format: 'binary' } })
  @ApiNotFoundResponse()
  findOne(@Param('name') name: string, @Res() response: Response) {
    return this.covers.sendToVisitor(name, response);
  }
}
