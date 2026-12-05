import { Body, Controller, Get, Param, ParseUUIDPipe, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import type { JwtPayload } from '../auth/jwt-payload.interface';
import { AttendanceService } from './attendance.service';
import { OverviewQueryDto, RangeQueryDto, SaveSheetDto, SheetQueryDto } from './dto/attendance.dto';

// Mark karna: Principal (koi bhi section) aur Teacher (sirf apne sections).
// Dekhna: Principal sab, Teacher apne sections, Parent sirf apne bachon ki history.
@ApiTags('attendance')
@ApiBearerAuth()
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Roles(Role.PRINCIPAL, Role.TEACHER)
  @Get('sheet')
  sheet(@CurrentUser() user: JwtPayload, @Query() q: SheetQueryDto) {
    return this.attendance.sheet(user, q);
  }

  @Roles(Role.PRINCIPAL, Role.TEACHER)
  @Put('sheet')
  saveSheet(@CurrentUser() user: JwtPayload, @Body() dto: SaveSheetDto) {
    return this.attendance.saveSheet(user, dto);
  }

  @Roles(Role.PRINCIPAL, Role.TEACHER)
  @Get('overview')
  overview(@CurrentUser() user: JwtPayload, @Query() q: OverviewQueryDto) {
    return this.attendance.overview(user, q.date);
  }

  @Roles(Role.PRINCIPAL, Role.TEACHER)
  @Get('sections/:sectionId/summary')
  sectionSummary(
    @CurrentUser() user: JwtPayload,
    @Param('sectionId', ParseUUIDPipe) sectionId: string,
    @Query() q: RangeQueryDto,
  ) {
    return this.attendance.sectionSummary(user, sectionId, q);
  }

  @Roles(Role.PRINCIPAL, Role.TEACHER, Role.PARENT)
  @Get('students/:studentId')
  studentHistory(
    @CurrentUser() user: JwtPayload,
    @Param('studentId', ParseUUIDPipe) studentId: string,
    @Query() q: RangeQueryDto,
  ) {
    return this.attendance.studentHistory(user, studentId, q);
  }
}
