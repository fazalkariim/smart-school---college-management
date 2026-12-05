import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator';
import { AttendanceStatus } from '../attendance-record.entity';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const DATE_MESSAGE = 'must be a date in YYYY-MM-DD format';

export class SheetQueryDto {
  @ApiProperty()
  @IsUUID()
  sectionId!: string;

  @ApiPropertyOptional({ example: '2026-12-05', description: 'Khali ho to aaj ki date' })
  @IsOptional()
  @Matches(DATE_ONLY, { message: `date ${DATE_MESSAGE}` })
  @IsISO8601({ strict: true })
  date?: string;
}

export class AttendanceEntryDto {
  @ApiProperty()
  @IsUUID()
  studentId!: string;

  @ApiProperty({ enum: AttendanceStatus })
  @IsEnum(AttendanceStatus)
  status!: AttendanceStatus;

  @ApiPropertyOptional({ example: 'Fever', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  @Trim()
  note?: string | null;
}

export class SaveSheetDto {
  @ApiProperty()
  @IsUUID()
  sectionId!: string;

  @ApiProperty({ example: '2026-12-05' })
  @Matches(DATE_ONLY, { message: `date ${DATE_MESSAGE}` })
  @IsISO8601({ strict: true })
  date!: string;

  @ApiProperty({ type: [AttendanceEntryDto], description: 'Jin students ka status dena hai (baqi waise hi rehte hain)' })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(300)
  @ValidateNested({ each: true })
  @Type(() => AttendanceEntryDto)
  entries!: AttendanceEntryDto[];
}

// from/to dono optional: khali ho to aakhri 30 din
export class RangeQueryDto {
  @ApiPropertyOptional({ example: '2026-11-01' })
  @IsOptional()
  @Matches(DATE_ONLY, { message: `from ${DATE_MESSAGE}` })
  @IsISO8601({ strict: true })
  from?: string;

  @ApiPropertyOptional({ example: '2026-11-30' })
  @IsOptional()
  @Matches(DATE_ONLY, { message: `to ${DATE_MESSAGE}` })
  @IsISO8601({ strict: true })
  to?: string;
}

export class OverviewQueryDto {
  @ApiPropertyOptional({ example: '2026-12-05', description: 'Khali ho to aaj ki date' })
  @IsOptional()
  @Matches(DATE_ONLY, { message: `date ${DATE_MESSAGE}` })
  @IsISO8601({ strict: true })
  date?: string;
}
