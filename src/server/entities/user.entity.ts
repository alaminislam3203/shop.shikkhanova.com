import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import type { Order } from './order.entity';

@Entity('tbl_users')
@Index(['email', 'companyId'], { unique: true })
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  @Column()
  email!: string;

  @Column({ nullable: true })
  phone?: string;

  @Column({ nullable: true })
  division?: string;

  @Column({ nullable: true })
  district?: string;

  @Column({ nullable: true })
  upazila?: string;

  @Column({ nullable: true })
  thana?: string;

  @Column({ nullable: true })
  postcode?: string;

  @Column({ nullable: true })
  dhakaArea?: string;

  @Column({ nullable: true })
  address?: string;

  @Column({ nullable: true })
  avatar?: string;

  @Column({ default: true })
  isActive!: boolean;

  @Column({ type: 'varchar', default: 'customer' })
  role!: 'customer' | 'admin';

  @OneToMany('orders', (order: Order) => order.customer)
  orders!: Order[];

  @Column({ type: 'int', default: 0 })
  successfulOrdersCount!: number;

  @Column({ type: 'int', default: 0 })
  cancelledOrdersCount!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @DeleteDateColumn({ nullable: true })
  deletedAt?: Date;

  @Column({ default: false })
  isBanned!: boolean;

  @Column({ type: 'text', nullable: true })
  banReason?: string | null;

  @Column({ type: 'timestamp', nullable: true })
  bannedAt?: Date | null;

  @Column({ nullable: false })
  companyId!: string;

  @Column({ nullable: true })
  passwordHash?: string;

  @Column({ nullable: true })
  passwordSalt?: string;

  @Column({ type: 'text', nullable: true })
  resetPasswordToken?: string | null;

  @Column({ type: 'timestamp', nullable: true })
  resetPasswordExpires?: Date | null;
}
