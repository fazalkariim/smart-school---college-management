import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { Role } from '../../common/enums/role.enum';
import { AppBaseEntity } from '../../database/base.entity';
import { School } from '../schools/school.entity';

@Entity('users')
// Composite FK (teacher_id, school_id) ke liye: user hamesha usi school ka ho
@Unique('uq_users_id_school', ['id', 'schoolId'])
@Index('uq_users_school_email', ['schoolId', 'email'], { unique: true })
// Super Admin ka school_id NULL hota hai, is liye uski email ke liye alag unique index
@Index('uq_users_super_admin_email', ['email'], { unique: true, where: '"school_id" IS NULL' })
export class User extends AppBaseEntity {
  // NULL = Super Admin
  @Column({ name: 'school_id', type: 'uuid', nullable: true })
  schoolId!: string | null;

  @ManyToOne(() => School, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'school_id' })
  school?: School;

  @Column({ type: 'varchar', length: 255 })
  email!: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 255 })
  passwordHash!: string;

  @Column({ name: 'full_name', type: 'varchar', length: 150 })
  fullName!: string;

  @Column({ type: 'enum', enum: Role })
  role!: Role;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ name: 'refresh_token_hash', type: 'varchar', length: 64, nullable: true })
  refreshTokenHash!: string | null;
}