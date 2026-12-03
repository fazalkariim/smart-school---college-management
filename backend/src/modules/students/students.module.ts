import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SchoolCounter } from './school-counter.entity';
import { StudentParent } from './student-parent.entity';
import { Student } from './student.entity';
import { StudentsController } from './students.controller';
import { StudentsService } from './students.service';

@Module({
  imports: [TypeOrmModule.forFeature([Student, StudentParent, SchoolCounter])],
  controllers: [StudentsController],
  providers: [StudentsService],
  exports: [TypeOrmModule],
})
export class StudentsModule {}
