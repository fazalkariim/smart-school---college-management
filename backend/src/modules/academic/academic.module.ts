import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClassSubject } from './class-subject.entity';
import { SchoolClass } from './class.entity';
import { ClassesController } from './classes.controller';
import { ClassesService } from './classes.service';
import { SectionsController } from './sections.controller';
import { SectionsService } from './sections.service';
import { Section } from './section.entity';
import { Subject } from './subject.entity';
import { SubjectsController } from './subjects.controller';
import { SubjectsService } from './subjects.service';
import { TeachingAssignmentsController } from './teaching-assignments.controller';
import { TeachingAssignment } from './teaching-assignment.entity';
import { TeachingService } from './teaching.service';

@Module({
  imports: [TypeOrmModule.forFeature([SchoolClass, Section, Subject, ClassSubject, TeachingAssignment])],
  controllers: [ClassesController, SectionsController, SubjectsController, TeachingAssignmentsController],
  providers: [ClassesService, SectionsService, SubjectsService, TeachingService],
  exports: [TypeOrmModule],
})
export class AcademicModule {}
