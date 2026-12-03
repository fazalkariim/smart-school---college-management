import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import type { JwtPayload } from '../auth/jwt-payload.interface';
import {
  CreateTeachingAssignmentDto,
  ListTeachingAssignmentsQueryDto,
  UpdateTeachingAssignmentDto,
} from './dto/teaching.dto';
import { TeachingService } from './teaching.service';

@ApiTags('academic: teaching assignments')
@ApiBearerAuth()
@Controller('teaching-assignments')
export class TeachingAssignmentsController {
  constructor(private readonly teaching: TeachingService) {}

  @Roles(Role.PRINCIPAL)
  @Post()
  create(@Body() dto: CreateTeachingAssignmentDto) {
    return this.teaching.createAssignment(dto);
  }

  // Teacher ko yahan sirf uski apni assignments milti hain
  @Roles(Role.PRINCIPAL, Role.TEACHER)
  @Get()
  list(@CurrentUser() user: JwtPayload, @Query() q: ListTeachingAssignmentsQueryDto) {
    return this.teaching.listAssignments(user, q);
  }

  @Roles(Role.PRINCIPAL)
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateTeachingAssignmentDto) {
    return this.teaching.updateAssignment(id, dto);
  }

  @Roles(Role.PRINCIPAL)
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.teaching.removeAssignment(id);
  }
}
