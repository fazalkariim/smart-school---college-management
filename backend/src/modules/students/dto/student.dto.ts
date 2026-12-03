import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { ParentRelation } from '../student-parent.entity';
import { Gender, StudentStatus } from '../student.entity';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const upper = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toUpperCase() : value);

export class ParentLinkDto {
  @ApiProperty({ description: 'Parent account ki user id (role PARENT)' })
  @IsUUID()
  userId!: string;

  @ApiProperty({ enum: ParentRelation })
  @IsEnum(ParentRelation)
  relation!: ParentRelation;
}

export class CreateStudentDto {
  @ApiProperty({ example: 'Ali Raza' })
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  @Trim()
  fullName!: string;

  @ApiPropertyOptional({ example: 'Raza Hussain', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  @Trim()
  fatherName?: string | null;

  @ApiProperty({ enum: Gender })
  @IsEnum(Gender)
  gender!: Gender;

  @ApiPropertyOptional({ example: '2015-04-20', nullable: true })
  @IsOptional()
  @Matches(DATE_ONLY, { message: 'dateOfBirth must be YYYY-MM-DD' })
  @IsISO8601({ strict: true })
  dateOfBirth?: string | null;

  @ApiPropertyOptional({ example: 'ADM-0001', description: 'Khali chorein to apne aap banta hai (ADM-0001, ADM-0002 ...)' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(30)
  @Transform(upper)
  admissionNo?: string;

  @ApiPropertyOptional({ example: '2026-04-01', description: 'Khali ho to aaj ki date' })
  @IsOptional()
  @Matches(DATE_ONLY, { message: 'admissionDate must be YYYY-MM-DD' })
  @IsISO8601({ strict: true })
  admissionDate?: string;

  @ApiPropertyOptional({ example: '0300-1234567', nullable: true })
  @IsOptional()
  @Matches(/^[0-9+\-\s()]{7,20}$/, { message: 'phone number is not valid' })
  phone?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  @Trim()
  address?: string | null;

  @ApiPropertyOptional({ description: 'Seedha section me daakhla (optional)' })
  @IsOptional()
  @IsUUID()
  sectionId?: string;

  @ApiPropertyOptional({ type: [ParentLinkDto], description: 'Parents ke accounts jodna (optional, max 5)' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(5)
  @ValidateNested({ each: true })
  @Type(() => ParentLinkDto)
  parents?: ParentLinkDto[];
}

// Section aur status alag endpoints se badalte hain
export class UpdateStudentDto extends PartialType(OmitType(CreateStudentDto, ['sectionId', 'parents'] as const)) {}

export class AssignSectionDto {
  @ApiProperty({ nullable: true, description: 'Naya section. null bhej kar section khali kar sakte hain' })
  @ValidateIf((o: AssignSectionDto) => o.sectionId !== null && o.sectionId !== undefined)
  @IsUUID()
  sectionId!: string | null;
}

export class ChangeStudentStatusDto {
  @ApiProperty({ enum: StudentStatus })
  @IsEnum(StudentStatus)
  status!: StudentStatus;
}

export class ListStudentsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Naam, father ka naam ya admission number' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: StudentStatus })
  @IsOptional()
  @IsEnum(StudentStatus)
  status?: StudentStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  classId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  sectionId?: string;
}
