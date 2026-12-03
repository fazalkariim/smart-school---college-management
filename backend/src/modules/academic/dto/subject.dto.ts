import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator';

export class CreateSubjectDto {
  @ApiProperty({ example: 'Mathematics' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @Trim()
  name!: string;

  @ApiPropertyOptional({ example: 'MATH', description: 'Chota code (capital letters me save hota hai)', nullable: true })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  code?: string | null;
}

export class UpdateSubjectDto extends PartialType(CreateSubjectDto) {}
