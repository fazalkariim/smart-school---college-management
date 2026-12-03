import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { TenantEntity } from '../../database/base.entity';
import { User } from '../users/user.entity';
import { Section } from './section.entity';
import { Subject } from './subject.entity';

// Kis section me kaun sa subject kaun sa teacher parhata hai
@Entity('teaching_assignments')
@Index('uq_teaching_section_subject', ['sectionId', 'subjectId'], { unique: true })
export class TeachingAssignment extends TenantEntity {
  @Column({ name: 'section_id', type: 'uuid' })
  sectionId!: string;

  @ManyToOne(() => Section, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn([
    { name: 'section_id', referencedColumnName: 'id' },
    { name: 'school_id', referencedColumnName: 'schoolId' },
  ])
  section?: Section;

  @Index()
  @Column({ name: 'subject_id', type: 'uuid' })
  subjectId!: string;

  @ManyToOne(() => Subject, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn([
    { name: 'subject_id', referencedColumnName: 'id' },
    { name: 'school_id', referencedColumnName: 'schoolId' },
  ])
  subject?: Subject;

  @Index()
  @Column({ name: 'teacher_id', type: 'uuid' })
  teacherId!: string;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn([
    { name: 'teacher_id', referencedColumnName: 'id' },
    { name: 'school_id', referencedColumnName: 'schoolId' },
  ])
  teacher?: User;
}
