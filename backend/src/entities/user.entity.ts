import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToMany, JoinTable, ManyToOne, JoinColumn,
} from 'typeorm';
import { Role } from './role.entity';
import { Location } from './location.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 50, unique: true })
  username: string;

  @Column({ length: 255, select: false })
  password: string;

  @Column({ length: 100 })
  name: string;

  @Column({ name: 'phone_no', length: 20, nullable: true })
  phoneNo: string;

  @Column({ name: 'turret_name', length: 100, nullable: true })
  turretName: string;

  @Column({ length: 10, nullable: true })
  gender: string;

  @Column({ default: true })
  active: boolean;

  @CreateDateColumn({ name: 'created_on' })
  createdOn: Date;

  @ManyToOne(() => Location, { nullable: true, eager: false })
  @JoinColumn({ name: 'location_id' })
  location: Location;

  @ManyToMany(() => Role, (role) => role.users, { eager: true })
  @JoinTable({
    name: 'user_roles',
    joinColumn: { name: 'user_id' },
    inverseJoinColumn: { name: 'role_id' },
  })
  roles: Role[];
}
