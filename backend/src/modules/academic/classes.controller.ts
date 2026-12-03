import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import type { JwtPayload } from '../auth/jwt-payload.interface';
import { ClassesService } from './classes.service';
import { CreateClassDto, UpdateClassDto } from './dto/class.dto';
import { CreateSectionDto } from './dto/section.dto';
import { SetClassSubjectsDto } from './dto/teaching.dto';
import { SectionsService } from './sections.service';
import { TeachingService } from './teaching.service';

// Likhna (create/update/delete) sirf Principal. Parhna: Principal + Teacher (apni classes)
@ApiTags('academic: classes')
@ApiBearerAuth()
@Controller('classes')
export class ClassesController {
  constructor(
    private readonly classes: ClassesService,
    private readonly sections: SectionsService,
    private readonly teaching: TeachingService,
  ) {}

  @Roles(Role.PRINCIPAL)
  @Post()
  create(@Body() dto: CreateClassDto) {
    return this.classes.create(dto);
  }

  @Roles(Role.PRINCIPAL, Role.TEACHER)
  @Get()
  list(@CurrentUser() user: JwtPayload) {
    return this.classes.list(user);
  }

  @Roles(Role.PRINCIPAL, Role.TEACHER)
  @Get(':id')
  findOne(@CurrentUser() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
    return this.classes.findOne(user, id);
  }

  @Roles(Role.PRINCIPAL)
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateClassDto) {
    return this.classes.update(id, dto);
  }

  @Roles(Role.PRINCIPAL)
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.classes.remove(id);
  }

  // ----- sections of a class -----

  @Roles(Role.PRINCIPAL)
  @Post(':classId/sections')
  createSection(@Param('classId', ParseUUIDPipe) classId: string, @Body() dto: CreateSectionDto) {
    return this.sections.create(classId, dto);
  }

  @Roles(Role.PRINCIPAL, Role.TEACHER)
  @Get(':classId/sections')
  listSections(@CurrentUser() user: JwtPayload, @Param('classId', ParseUUIDPipe) classId: string) {
    return this.sections.listByClass(user, classId);
  }

  // ----- subjects of a class -----

  @Roles(Role.PRINCIPAL, Role.TEACHER)
  @Get(':classId/subjects')
  getSubjects(@CurrentUser() user: JwtPayload, @Param('classId', ParseUUIDPipe) classId: string) {
    return this.teaching.getClassSubjects(user, classId);
  }

  @Roles(Role.PRINCIPAL)
  @Put(':classId/subjects')
  setSubjects(@Param('classId', ParseUUIDPipe) classId: string, @Body() dto: SetClassSubjectsDto) {
    return this.teaching.setClassSubjects(classId, dto.subjectIds);
  }
}
