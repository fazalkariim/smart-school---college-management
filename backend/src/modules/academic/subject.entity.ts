import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { TenantEntity } from '../../database/base.entity';
import { School } from '../schools/school.entity';

@Entity('subjects')
@Unique('uq_subjects_id_school', ['id', 'schoolId'])
@Index('uq_subjects_school_name', ['schoolId', 'name'], { unique: true, where: '"deleted_at" IS NULL' })
@Index('uq_subjects_school_code', ['schoolId', 'code'], {
  unique: true,
  where: '"deleted_at" IS NULL AND "code" IS NOT NULL',
})
export class Subject extends TenantEntity {
  @ManyToOne(() => School, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'school_id' })
  school?: School;

  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  code!: string | null;
}
