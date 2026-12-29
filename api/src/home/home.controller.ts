import { Controller, Get } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { HomeDto } from './home.dto.js';
import { HomeService } from './home.service.js';

@Public()
@Controller('home')
export class HomeController {
  constructor(private readonly service: HomeService) {}

  @Get()
  find(): Promise<HomeDto> {
    return this.service.find();
  }
}
