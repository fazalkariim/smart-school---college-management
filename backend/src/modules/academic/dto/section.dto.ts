import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator';

export class CreateSectionDto {
  @ApiProperty({ example: 'A' })
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  @Trim()
  name!: string;

  @ApiPropertyOptional({ default: 40, minimum: 1, maximum: 200 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  capacity?: number;

  @ApiPropertyOptional({ description: 'Class teacher ki user id. null bhej kar hata sakte hain', nullable: true })
  @IsOptional()
  @IsUUID()
  classTeacherId?: string | null;
}

export class UpdateSectionDto extends PartialType(CreateSectionDto) {}
