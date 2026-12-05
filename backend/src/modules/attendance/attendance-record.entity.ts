import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { TenantEntity } from '../../database/base.entity';
import { Section } from '../academic/section.entity';
import { Student } from '../students/student.entity';
import { User } from '../users/user.entity';

export enum AttendanceStatus {
  PRESENT = 'PRESENT',
  ABSENT = 'ABSENT',
  LATE = 'LATE',
  LEAVE = 'LEAVE',
}

// Ek student ka ek din ka status. Ghalti ho to dobara mark karne se wahi row update hoti hai
// (isi liye deleted_at kabhi use nahi hota). section_id us din ka section hai, taake section badalne
// ke baad bhi purani attendance sahi section ke saath rahe.
@Entity('attendance_records')
@Unique('uq_attendance_student_date', ['studentId', 'attendanceDate'])
@Index('idx_attendance_school_section_date', ['schoolId', 'sectionId', 'attendanceDate'])
export class AttendanceRecord extends TenantEntity {
  @Column({ name: 'student_id', type: 'uuid' })
  studentId!: string;

  @ManyToOne(() => Student, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn([
    { name: 'student_id', referencedColumnName: 'id' },
    { name: 'school_id', referencedColumnName: 'schoolId' },
  ])
  student?: Student;

  @Column({ name: 'section_id', type: 'uuid' })
  sectionId!: string;

  @ManyToOne(() => Section, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn([
    { name: 'section_id', referencedColumnName: 'id' },
    { name: 'school_id', referencedColumnName: 'schoolId' },
  ])
  section?: Section;

  // 'YYYY-MM-DD' string, timezone ka masla nahi
  @Column({ name: 'attendance_date', type: 'date' })
  attendanceDate!: string;

  @Column({ type: 'enum', enum: AttendanceStatus })
  status!: AttendanceStatus;

  @Column({ type: 'varchar', length: 200, nullable: true })
  note!: string | null;

  // Aakhri baar kis ne mark/badla
  @Column({ name: 'marked_by_id', type: 'uuid' })
  markedById!: string;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn([
    { name: 'marked_by_id', referencedColumnName: 'id' },
    { name: 'school_id', referencedColumnName: 'schoolId' },
  ])
  markedBy?: User;
}
