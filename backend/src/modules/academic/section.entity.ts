import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { TenantEntity } from '../../database/base.entity';
import { User } from '../users/user.entity';
import { SchoolClass } from './class.entity';

@Entity('sections')
@Unique('uq_sections_id_school', ['id', 'schoolId'])
@Index('uq_sections_class_name', ['classId', 'name'], { unique: true, where: '"deleted_at" IS NULL' })
export class Section extends TenantEntity {
  @Index()
  @Column({ name: 'class_id', type: 'uuid' })
  classId!: string;

  // Composite FK (class_id, school_id): doosre school ki class se link DB hi rok deta hai
  @ManyToOne(() => SchoolClass, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn([
    { name: 'class_id', referencedColumnName: 'id' },
    { name: 'school_id', referencedColumnName: 'schoolId' },
  ])
  schoolClass?: SchoolClass;

  @Column({ type: 'varchar', length: 20 })
  name!: string;

  @Column({ type: 'int', default: 40 })
  capacity!: number;

  // Class teacher (optional). NULL ho to FK check nahi lagta.
  @Column({ name: 'class_teacher_id', type: 'uuid', nullable: true })
  classTeacherId!: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn([
    { name: 'class_teacher_id', referencedColumnName: 'id' },
    { name: 'school_id', referencedColumnName: 'schoolId' },
  ])
  classTeacher?: User | null;
}
