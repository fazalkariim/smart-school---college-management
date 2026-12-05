import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { ResetPasswordDto, SetUserStatusDto, UpdateUserDto } from '../users/dto/update-user.dto';
import { ChangeSchoolStatusDto } from './dto/change-status.dto';
import { CreatePrincipalDto } from './dto/create-principal.dto';
import { CreateSchoolDto } from './dto/create-school.dto';
import { ListSchoolsQueryDto } from './dto/list-schools-query.dto';
import { UpdateSchoolDto } from './dto/update-school.dto';
import { SchoolsService } from './schools.service';

// Poora controller sirf Super Admin ke liye
@ApiTags('schools (Super Admin)')
@ApiBearerAuth()
@Roles(Role.SUPER_ADMIN)
@Controller('schools')
export class SchoolsController {
  constructor(private readonly schools: SchoolsService) {}

  @Post()
  create(@Body() dto: CreateSchoolDto) {
    return this.schools.create(dto);
  }

  @Get()
  list(@Query() query: ListSchoolsQueryDto) {
    return this.schools.list(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.schools.findOne(id);
  }

  // Student limit aur ab tak kitni use hui
  @Get(':id/usage')
  usage(@Param('id', ParseUUIDPipe) id: string) {
    return this.schools.getUsage(id);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateSchoolDto) {
    return this.schools.update(id, dto);
  }

  // Activate / deactivate / suspend / reactivate
  @Patch(':id/status')
  setStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ChangeSchoolStatusDto) {
    return this.schools.setStatus(id, dto);
  }

  @Get(':id/principals')
  listPrincipals(@Param('id', ParseUUIDPipe) id: string) {
    return this.schools.listPrincipals(id);
  }

  @Post(':id/principals')
  addPrincipal(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreatePrincipalDto) {
    return this.schools.addPrincipal(id, dto);
  }

  // Principal ka naam / email theek karna
  @Patch(':id/principals/:userId')
  updatePrincipal(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: UpdateUserDto,
  ) {
    return this.schools.updatePrincipal(id, userId, dto);
  }

  // Principal ka account band / dobara chalu
  @Patch(':id/principals/:userId/status')
  setPrincipalStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: SetUserStatusDto,
  ) {
    return this.schools.setPrincipalStatus(id, userId, dto);
  }

  // Principal apna password bhool jaye to Super Admin naya set karta hai
  @Post(':id/principals/:userId/reset-password')
  @HttpCode(200)
  resetPrincipalPassword(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: ResetPasswordDto,
  ) {
    return this.schools.resetPrincipalPassword(id, userId, dto);
  }
}
