import { Column, Entity } from 'typeorm';
import { AppBaseEntity } from '../../database/base.entity';

export enum SchoolStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
}

@Entity('schools')
export class School extends AppBaseEntity {
  // Unique School ID, jaise SCH-0001
  @Column({ type: 'varchar', length: 30, unique: true })
  code!: string;

  @Column({ type: 'varchar', length: 150 })
  name!: string;

  // Branded URL/subdomain ke liye, jaise "abc" => abc.aybil.edu
  @Column({ type: 'varchar', length: 100, unique: true, nullable: true })
  slug?: string;

  @Column({ type: 'enum', enum: SchoolStatus, default: SchoolStatus.ACTIVE })
  status!: SchoolStatus;

  // Default 40 students, Super Admin badha sakta hai
  @Column({ name: 'student_limit', type: 'int', default: 40 })
  studentLimit!: number;

  @Column({ name: 'monthly_rent', type: 'numeric', precision: 12, scale: 2, default: 0 })
  monthlyRent!: string;

  @Column({ name: 'yearly_rent', type: 'numeric', precision: 12, scale: 2, default: 0 })
  yearlyRent!: string;

  // logo, colors, banner wagaira
  @Column({ type: 'jsonb', default: () => `'{}'` })
  branding!: Record<string, unknown>;

  // Premium features on/off
  @Column({ name: 'premium_features', type: 'jsonb', default: () => `'{}'` })
  premiumFeatures!: Record<string, boolean>;
}