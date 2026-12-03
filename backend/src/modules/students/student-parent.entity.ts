import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { TenantEntity } from '../../database/base.entity';
import { User } from '../users/user.entity';
import { Student } from './student.entity';

export enum ParentRelation {
  FATHER = 'FATHER',
  MOTHER = 'MOTHER',
  GUARDIAN = 'GUARDIAN',
  OTHER = 'OTHER',
}

// Parent account ka link bachay se. Parent portal par parent ko sirf yehi bachay dikhte hain.
@Entity('student_parents')
@Index('uq_student_parents_student_parent', ['studentId', 'parentUserId'], { unique: true })
export class StudentParent extends TenantEntity {
  @Column({ name: 'student_id', type: 'uuid' })
  studentId!: string;

  @ManyToOne(() => Student, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn([
    { name: 'student_id', referencedColumnName: 'id' },
    { name: 'school_id', referencedColumnName: 'schoolId' },
  ])
  student?: Student;

  @Index()
  @Column({ name: 'parent_user_id', type: 'uuid' })
  parentUserId!: string;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn([
    { name: 'parent_user_id', referencedColumnName: 'id' },
    { name: 'school_id', referencedColumnName: 'schoolId' },
  ])
  parent?: User;

  @Column({ type: 'enum', enum: ParentRelation })
  relation!: ParentRelation;
}
