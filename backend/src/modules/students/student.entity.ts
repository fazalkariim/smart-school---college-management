import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { TenantEntity } from '../../database/base.entity';
import { Section } from '../academic/section.entity';
import { School } from '../schools/school.entity';

export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER',
}

// ACTIVE students hi school ki limit aur section ki capacity me ginay jate hain
export enum StudentStatus {
  ACTIVE = 'ACTIVE',
  LEFT = 'LEFT',
  GRADUATED = 'GRADUATED',
}

@Entity('students')
@Unique('uq_students_id_school', ['id', 'schoolId'])
@Index('uq_students_school_admission_no', ['schoolId', 'admissionNo'], {
  unique: true,
  where: '"deleted_at" IS NULL',
})
@Index('idx_students_school_status', ['schoolId', 'status'])
export class Student extends TenantEntity {
  @ManyToOne(() => School, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'school_id' })
  school?: School;

  @Column({ name: 'admission_no', type: 'varchar', length: 30 })
  admissionNo!: string;

  @Column({ name: 'full_name', type: 'varchar', length: 150 })
  fullName!: string;

  @Column({ name: 'father_name', type: 'varchar', length: 150, nullable: true })
  fatherName!: string | null;

  @Column({ type: 'enum', enum: Gender })
  gender!: Gender;

  // Date columns string ('YYYY-MM-DD') me aate hain, timezone ka masla nahi
  @Column({ name: 'date_of_birth', type: 'date', nullable: true })
  dateOfBirth!: string | null;

  @Column({ name: 'admission_date', type: 'date', default: () => 'CURRENT_DATE' })
  admissionDate!: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  phone!: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  address!: string | null;

  @Column({ type: 'enum', enum: StudentStatus, default: StudentStatus.ACTIVE })
  status!: StudentStatus;

  // Abhi ka section. Active student ka section khali bhi ho sakta hai (admission hui, section baad me)
  @Index()
  @Column({ name: 'section_id', type: 'uuid', nullable: true })
  sectionId!: string | null;

  @ManyToOne(() => Section, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn([
    { name: 'section_id', referencedColumnName: 'id' },
    { name: 'school_id', referencedColumnName: 'schoolId' },
  ])
  section?: Section | null;
}
