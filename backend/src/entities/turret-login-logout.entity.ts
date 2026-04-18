import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Turret } from './turret.entity';

@Entity('turret_login_logout')
export class TurretLoginLogout {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'turret_name', length: 100, nullable: true })
  turretName: string;

  @Column({ name: 'login_time', nullable: true })
  loginTime: Date;

  @Column({ name: 'logout_time', nullable: true })
  logoutTime: Date;

  @Column({ name: 'login_state', length: 50, nullable: true, default: 'Login' })
  loginState: string;

  @Column({ name: 'logout_state', length: 50, nullable: true, default: 'N/A' })
  logoutState: string;

  @Column({ name: 'session_duration', length: 50, nullable: true })
  sessionDuration: string;

  @Column({ name: 'session_duration_sec', nullable: true })
  sessionDurationSec: number;

  @Column({ length: 20, nullable: true, default: 'Active' })
  status: string;

  @CreateDateColumn({ name: 'created_on' })
  createdOn: Date;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Turret, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'turret_id' })
  turret: Turret;
}
