import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  UpdateDateColumn, ManyToOne, JoinColumn,
} from 'typeorm';
import { Location } from './location.entity';

@Entity('ip_phones')
export class IpPhone {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100 })
  name: string;

  @Column({ name: 'ip_address', length: 45 })
  ipAddress: string;

  @Column({ length: 20, nullable: true })
  extension: string;

  @Column({ length: 100, nullable: true })
  model: string;

  @Column({ default: true })
  active: boolean;

  @Column({ length: 20, default: 'Offline' })
  status: string;

  @CreateDateColumn({ name: 'created_on' })
  createdOn: Date;

  @UpdateDateColumn({ name: 'updated_on' })
  updatedOn: Date;

  @ManyToOne(() => Location, { nullable: true, eager: false })
  @JoinColumn({ name: 'location_id' })
  location: Location;
}
