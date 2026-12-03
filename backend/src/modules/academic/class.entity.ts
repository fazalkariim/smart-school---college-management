import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { TenantEntity } from '../../database/base.entity';
import { School } from '../schools/school.entity';

// "Class" JS ka keyword-jaisa naam hai, is liye SchoolClass (table: classes)
@Entity('classes')
// (id, school_id) unique: dusri tables isse composite FK se judti hain, taake cross-school reference DB level par hi na ban sake
@Unique('uq_classes_id_school', ['id', 'schoolId'])
@Index('uq_classes_school_name', ['schoolId', 'name'], { unique: true, where: '"deleted_at" IS NULL' })
export class SchoolClass extends TenantEntity {
  @ManyToOne(() => School, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'school_id' })
  school?: School;

  @Column({ type: 'varchar', length: 50 })
  name!: string;

  // Classes ko sahi tarteeb (Nursery, KG, 1, 2 ...) me dikhane ke liye
  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder!: number;
}
