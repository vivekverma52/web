import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  UpdateDateColumn, ManyToOne, JoinColumn,
} from 'typeorm';
import { Location } from './location.entity';

export enum CallState {
  IDLE = 'Idle',
  RINGING = 'Ringing',
  CONVERSATION = 'Conversation',
  HOLD = 'Hold',
}

@Entity('turrets')
export class Turret {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100 })
  name: string;

  @Column({ name: 'ip_address', length: 45 })
  ipAddress: string;

  @Column({ default: 5060 })
  port: number;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  latitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  longitude: number;

  @Column({ default: true })
  active: boolean;

  @Column({ name: 'call_state', type: 'enum', enum: CallState, default: CallState.IDLE })
  callState: CallState;

  @Column({ name: 'total_lines', default: 1 })
  totalLines: number;

  @Column({ length: 255, nullable: true })
  description: string;

  @CreateDateColumn({ name: 'created_on' })
  createdOn: Date;

  @UpdateDateColumn({ name: 'updated_on' })
  updatedOn: Date;

  @ManyToOne(() => Location, { nullable: true, eager: false })
  @JoinColumn({ name: 'location_id' })
  location: Location;
}
