import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import type { JwtPayload } from '../auth/jwt-payload.interface';
import { UpdateSectionDto } from './dto/section.dto';
import { SectionsService } from './sections.service';

@ApiTags('academic: sections')
@ApiBearerAuth()
@Controller('sections')
export class SectionsController {
  constructor(private readonly sections: SectionsService) {}

  @Roles(Role.PRINCIPAL, Role.TEACHER)
  @Get(':id')
  findOne(@CurrentUser() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
    return this.sections.findOne(user, id);
  }

  @Roles(Role.PRINCIPAL)
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateSectionDto) {
    return this.sections.update(id, dto);
  }

  @Roles(Role.PRINCIPAL)
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.sections.remove(id);
  }
}
