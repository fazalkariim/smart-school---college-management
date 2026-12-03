import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateSchoolDto } from './create-school.dto';

// Sab fields optional. Principal yahan se nahi, /schools/:id/principals se banta hai.
export class UpdateSchoolDto extends PartialType(OmitType(CreateSchoolDto, ['principal'] as const)) {}
