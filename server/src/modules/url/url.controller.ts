import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';

import { UrlService } from './url.service';
import { CreateUrlDto } from './dto/create-url.dto';
import { UpdateUrlDto } from './dto/update-url.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import type { Response } from 'express';
import { PaginationDto } from './dto/pagination.dto';

@Controller('urls')
export class UrlController {
  constructor(private readonly urlService: UrlService) {}

  // Create a short URL
  @Post()
  @UseGuards(JwtAuthGuard)
  create(
    @Body() createUrlDto: CreateUrlDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.urlService.create(createUrlDto, user.id);
  }

  // Get all URLs of the logged-in user
  @Get()
  @UseGuards(JwtAuthGuard)
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() paginationDto: PaginationDto,
  ) {
    return this.urlService.findAll(user.id, paginationDto);
  }

  // Get one URL
  @Get('my/:id')
  @UseGuards(JwtAuthGuard)
  findOne(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.urlService.findOne(id, user.id);
  }

  // Update a URL
  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(
    @Param('id') id: string,
    @Body() updateUrlDto: UpdateUrlDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.urlService.update(id, user.id, updateUrlDto.originalUrl);
  }

  // Delete a URL
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  delete(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.urlService.delete(id, user.id);
  }

  // Public short URL redirect
  @Get(':shortCode')
  async redirect(
    @Param('shortCode') shortCode: string,
    @Res() response: Response,
  ) {
    const originalUrl = await this.urlService.redirect(shortCode);

    return response.redirect(302, originalUrl);
  }
}
