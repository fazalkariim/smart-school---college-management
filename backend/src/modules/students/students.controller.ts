import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import type { JwtPayload } from '../auth/jwt-payload.interface';
import {
  AssignSectionDto,
  ChangeStudentStatusDto,
  CreateStudentDto,
  ListStudentsQueryDto,
  ParentLinkDto,
  UpdateStudentDto,
} from './dto/student.dto';
import { StudentsService } from './students.service';

// Likhna sirf Principal. Parhna: Principal (sab), Teacher (apne sections), Parent (apne bachay)
@ApiTags('students')
@ApiBearerAuth()
@Controller('students')
export class StudentsController {
  constructor(private readonly students: StudentsService) {}

  @Roles(Role.PRINCIPAL)
  @Post()
  create(@Body() dto: CreateStudentDto) {
    return this.students.create(dto);
  }

  @Roles(Role.PRINCIPAL, Role.TEACHER, Role.PARENT)
  @Get()
  list(@CurrentUser() user: JwtPayload, @Query() q: ListStudentsQueryDto) {
    return this.students.list(user, q);
  }

  // :id se pehle, warna "capacity" id samjha jayega
  @Roles(Role.PRINCIPAL)
  @Get('capacity')
  capacity() {
    return this.students.capacity();
  }

  @Roles(Role.PRINCIPAL, Role.TEACHER, Role.PARENT)
  @Get(':id')
  findOne(@CurrentUser() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
    return this.students.findOne(user, id);
  }

  @Roles(Role.PRINCIPAL)
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateStudentDto) {
    return this.students.update(id, dto);
  }

  @Roles(Role.PRINCIPAL)
  @Patch(':id/section')
  assignSection(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AssignSectionDto) {
    return this.students.assignSection(id, dto);
  }

  @Roles(Role.PRINCIPAL)
  @Patch(':id/status')
  setStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ChangeStudentStatusDto) {
    return this.students.setStatus(id, dto);
  }

  @Roles(Role.PRINCIPAL)
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.students.remove(id);
  }

  @Roles(Role.PRINCIPAL)
  @Post(':id/parents')
  linkParent(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ParentLinkDto) {
    return this.students.linkParent(id, dto);
  }

  @Roles(Role.PRINCIPAL)
  @Delete(':id/parents/:userId')
  unlinkParent(@Param('id', ParseUUIDPipe) id: string, @Param('userId', ParseUUIDPipe) userId: string) {
    return this.students.unlinkParent(id, userId);
  }
}
