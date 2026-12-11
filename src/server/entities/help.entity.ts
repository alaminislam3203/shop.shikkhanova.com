import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
} from 'typeorm';
import { SupportStatus } from './enums';

@Entity('tbl_support')
export class Help {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  email!: string;

  @Column({ type: 'text' })
  issue!: string;

  @Column({ type: 'varchar', default: SupportStatus.PENDING })
  status!: SupportStatus;

  @Column({ nullable: false })
  companyId!: string;

  @Column({ type: 'varchar', nullable: true, default: 'medium' })
  priority!: string;

  @Column('json', { nullable: true, default: () => "'[]'" })
  tags!: string[];

  @Column('json', { nullable: true, default: () => "'[]'" })
  attachments!: string[];

  @Column('json', { nullable: true, default: () => "'[]'" })
  replies!: Array<{ message: string; author: string; createdAt: string }>;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @DeleteDateColumn({ nullable: true })
  deletedAt?: Date;
}
