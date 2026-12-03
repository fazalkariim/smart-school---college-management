import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator';
import { Role } from '../../../common/enums/role.enum';

// Principal sirf Teacher aur Parent ke accounts bana sakta hai (Principal Super Admin banata hai)
export const MANAGEABLE_ROLES = [Role.TEACHER, Role.PARENT] as const;

export class CreateUserDto {
  @ApiProperty({ example: 'Sara Ahmed' })
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  @Trim()
  fullName!: string;

  @ApiProperty({ example: 'sara@school.edu.pk' })
  @IsEmail()
  @MaxLength(255)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  email!: string;

  @ApiProperty({ minLength: 8, example: 'Temp@12345', description: 'Pehla password. User baad me change kar sakta hai' })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @ApiProperty({ enum: MANAGEABLE_ROLES })
  @IsIn(MANAGEABLE_ROLES)
  role!: Role.TEACHER | Role.PARENT;
}
