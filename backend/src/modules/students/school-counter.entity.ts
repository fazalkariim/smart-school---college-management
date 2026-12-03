import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { School } from '../schools/school.entity';

// Har school ke apne counters (admission number waghera). Atomic increment ke liye.
@Entity('school_counters')
export class SchoolCounter {
  @PrimaryColumn({ name: 'school_id', type: 'uuid' })
  schoolId!: string;

  @PrimaryColumn({ type: 'varchar', length: 50 })
  name!: string;

  @Column({ type: 'int', default: 0 })
  value!: number;

  @ManyToOne(() => School, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'school_id' })
  school?: School;
}
