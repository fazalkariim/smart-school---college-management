import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayUnique, IsArray, IsOptional, IsUUID } from 'class-validator';

export class SetClassSubjectsDto {
  @ApiProperty({ type: [String], description: 'Is class ke subjects ki poori list (purani list replace hoti hai)' })
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(60)
  @IsUUID('all', { each: true })
  subjectIds!: string[];
}

export class CreateTeachingAssignmentDto {
  @ApiProperty()
  @IsUUID()
  sectionId!: string;

  @ApiProperty()
  @IsUUID()
  subjectId!: string;

  @ApiProperty({ description: 'Teacher ki user id' })
  @IsUUID()
  teacherId!: string;
}

export class UpdateTeachingAssignmentDto {
  @ApiProperty({ description: 'Naya teacher' })
  @IsUUID()
  teacherId!: string;
}

export class ListTeachingAssignmentsQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  classId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  sectionId?: string;

  @ApiPropertyOptional({ description: 'Teacher login ho to ye ignore hota hai (sirf apni assignments milti hain)' })
  @IsOptional()
  @IsUUID()
  teacherId?: string;
}
