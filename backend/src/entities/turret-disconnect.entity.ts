import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, JoinColumn,
} from 'typeorm';
import { Turret } from './turret.entity';

@Entity('turret_disconnect')
export class TurretDisconnect {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'turret_name', length: 100, nullable: true })
  turretName: string;

  @Column({ name: 'call_id', length: 100, nullable: true })
  callId: string;

  @Column({ name: 'line_no', length: 20, nullable: true })
  lineNo: string;

  @Column({ name: 'party_number', length: 50, nullable: true })
  partyNumber: string;

  @Column({ name: 'disconnect_time', nullable: true })
  disconnectTime: Date;

  @Column({ name: 'reconnect_time', nullable: true })
  reconnectTime: Date;

  @Column({ length: 255, nullable: true })
  reason: string;

  @CreateDateColumn({ name: 'created_on' })
  createdOn: Date;

  @ManyToOne(() => Turret, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'turret_id' })
  turret: Turret;
}
