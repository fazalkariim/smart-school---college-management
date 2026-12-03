import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { SchoolStatus } from '../school.entity';

export class ChangeSchoolStatusDto {
  @ApiProperty({ enum: SchoolStatus, example: SchoolStatus.SUSPENDED })
  @IsEnum(SchoolStatus)
  status!: SchoolStatus;
}
