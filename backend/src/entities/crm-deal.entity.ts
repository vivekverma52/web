import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  UpdateDateColumn, ManyToOne, JoinColumn,
} from 'typeorm';
import { Turret } from './turret.entity';

@Entity('crm_deals')
export class CrmDeal {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'deal_ref', length: 100, unique: true, nullable: true })
  dealRef: string;

  @Column({ name: 'deal_title', length: 255, nullable: true })
  dealTitle: string;

  @Column({ type: 'decimal', precision: 15, scale: 2, nullable: true })
  amount: number;

  @Column({ length: 10, default: 'USD' })
  currency: string;

  @Column({ length: 50, nullable: true })
  stage: string;

  @Column({ name: 'contact_name', length: 100, nullable: true })
  contactName: string;

  @Column({ name: 'contact_phone', length: 50, nullable: true })
  contactPhone: string;

  @CreateDateColumn({ name: 'created_on' })
  createdOn: Date;

  @UpdateDateColumn({ name: 'updated_on' })
  updatedOn: Date;

  @ManyToOne(() => Turret, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'turret_id' })
  turret: Turret;
}
