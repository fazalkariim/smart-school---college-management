import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { TenantEntity } from '../../database/base.entity';
import { SchoolClass } from './class.entity';
import { Subject } from './subject.entity';

// Kis class me kaun se subjects parhaye jate hain (curriculum)
@Entity('class_subjects')
@Index('uq_class_subjects_class_subject', ['classId', 'subjectId'], { unique: true })
export class ClassSubject extends TenantEntity {
  @Column({ name: 'class_id', type: 'uuid' })
  classId!: string;

  @ManyToOne(() => SchoolClass, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn([
    { name: 'class_id', referencedColumnName: 'id' },
    { name: 'school_id', referencedColumnName: 'schoolId' },
  ])
  schoolClass?: SchoolClass;

  @Index()
  @Column({ name: 'subject_id', type: 'uuid' })
  subjectId!: string;

  @ManyToOne(() => Subject, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn([
    { name: 'subject_id', referencedColumnName: 'id' },
    { name: 'school_id', referencedColumnName: 'schoolId' },
  ])
  subject?: Subject;
}
