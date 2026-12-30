import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { randomBytes } from 'crypto';

import { UrlRepository } from './repositories/url.repository';
import { CreateUrlDto } from './dto/create-url.dto';
import { Types } from 'mongoose';
import { PaginationDto } from './dto/pagination.dto';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class UrlService {
  constructor(
    private readonly urlRepository: UrlRepository,
    private readonly configService: ConfigService,
  ) {}

  private get appUrl(): string {
    return this.configService.getOrThrow<string>('APP_URL').replace(/\/+$/, '');
  }

  // Generate a unique short code
  private async generateUniqueCode(): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt++) {
      const shortCode = randomBytes(5).toString('base64url');

      const existingUrl = await this.urlRepository.findByShortCode(shortCode);

      if (!existingUrl) {
        return shortCode;
      }
    }

    throw new ConflictException(
      'Unable to generate a unique short code. Please try again.',
    );
  }

  // Create a shortened URL
  async create(createUrlDto: CreateUrlDto, userId: string) {
    const shortCode = await this.generateUniqueCode();

    const url = await this.urlRepository.create({
      originalUrl: createUrlDto.originalUrl,
      shortCode,
      userId: new Types.ObjectId(userId),
      clickCount: 0,
    });

    return {
      id: url._id.toString(),
      originalUrl: url.originalUrl,
      shortCode: url.shortCode,
      shortUrl: `${process.env.APP_URL}/api/v1/urls/${url.shortCode}`,
      clickCount: url.clickCount,
      createdAt: url.createdAt,
    };
  }

  // Get all URLs belonging to a user

  async findAll(userId: string, paginationDto: PaginationDto) {
    const { page, limit } = paginationDto;

    const skip = (page - 1) * limit;

    const [urls, total] = await Promise.all([
      this.urlRepository.findAllByUserId(userId, skip, limit),
      this.urlRepository.countByUserId(userId),
    ]);

    return {
      urls: urls.map((url) => ({
        id: url._id.toString(),
        originalUrl: url.originalUrl,
        shortCode: url.shortCode,
        shortUrl: `${this.appUrl}/api/v1/urls/${url.shortCode}`,
        clickCount: url.clickCount,
        createdAt: url.createdAt,
        updatedAt: url.updatedAt,
      })),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Get one URL belonging to a user
  async findOne(id: string, userId: string) {
    const url = await this.urlRepository.findByIdAndUserId(id, userId);

    if (!url) {
      throw new NotFoundException('URL not found');
    }

    return url;
  }

  // Update an existing URL
  async update(id: string, userId: string, originalUrl: string) {
    const url = await this.urlRepository.updateById(id, userId, originalUrl);

    if (!url) {
      throw new NotFoundException('URL not found');
    }

    return url;
  }

  // Delete an existing URL
  async delete(id: string, userId: string) {
    const url = await this.urlRepository.deleteById(id, userId);

    if (!url) {
      throw new NotFoundException('URL not found');
    }

    return {
      message: 'URL deleted successfully',
    };
  }

  // Public redirect and click tracking
  async redirect(shortCode: string) {
    const url = await this.urlRepository.incrementClickCount(shortCode);

    if (!url) {
      throw new NotFoundException('Short URL not found');
    }

    return url.originalUrl;
  }
}
