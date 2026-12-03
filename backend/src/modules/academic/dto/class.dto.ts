import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator';

export class CreateClassDto {
  @ApiProperty({ example: 'Grade 5' })
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  @Trim()
  name!: string;

  @ApiPropertyOptional({ default: 0, description: 'Classes ki tarteeb (chhoti se bari)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1000)
  sortOrder?: number;
}

export class UpdateClassDto extends PartialType(CreateClassDto) {}
