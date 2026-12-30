import { IsNotEmpty, IsString, IsUrl, MaxLength } from 'class-validator';

export class UpdateUrlDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2048)
  @IsUrl({
    protocols: ['http', 'https'],
    require_protocol: true,
  })
  originalUrl!: string;
}
