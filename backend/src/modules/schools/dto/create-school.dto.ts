import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { CreatePrincipalDto } from './create-principal.dto';

export class CreateSchoolDto {
  @ApiProperty({ example: 'Al-Noor Public School' })
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  name!: string;

  @ApiPropertyOptional({
    example: 'alnoor',
    description: 'Branded URL/subdomain. Sirf lowercase letters, numbers aur hyphen.',
  })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'slug can only contain lowercase letters, numbers and hyphens (-)',
  })
  slug?: string;

  @ApiPropertyOptional({ default: 40, description: 'Student capacity (default 40)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000)
  studentLimit?: number;

  @ApiPropertyOptional({ default: 0, example: 15000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999)
  monthlyRent?: number;

  @ApiPropertyOptional({ default: 0, example: 150000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999)
  yearlyRent?: number;

  @ApiPropertyOptional({ example: { primaryColor: '#0f766e', logoUrl: 'https://example.com/logo.png' } })
  @IsOptional()
  @IsObject()
  branding?: Record<string, unknown>;

  @ApiPropertyOptional({ example: { whatsapp: true, biometric: false } })
  @IsOptional()
  @IsObject()
  premiumFeatures?: Record<string, boolean>;

  @ApiPropertyOptional({ type: () => CreatePrincipalDto, description: 'Saath hi principal ka account bana dein' })
  @IsOptional()
  @ValidateNested()
  @Type(() => CreatePrincipalDto)
  principal?: CreatePrincipalDto;
}
