import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { SystemUser } from './systemuser.entity';
import { ActivityAction, ActivityEntity } from './enums';

@Entity('activity_logs')
export class ActivityLog {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ nullable: false })
  companyId!: string;

  @Column({
    type: 'enum',
    enum: ActivityAction,
    nullable: false,
  })
  action!: ActivityAction;

  @Column({
    type: 'enum',
    enum: ActivityEntity,
    nullable: false,
  })
  entity!: ActivityEntity;

  @Column({ nullable: true })
  entityId?: number;

  @Column({ nullable: true })
  entityName?: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'json', nullable: true })
  oldValues?: Record<string, any>;

  @Column({ type: 'json', nullable: true })
  newValues?: Record<string, any>;

  @Column({ nullable: false })
  performedByUserId!: number;

  @ManyToOne(() => SystemUser, { nullable: false })
  @JoinColumn({ name: 'performedByUserId' })
  performedBy!: SystemUser;

  @Column({ nullable: true })
  targetUserId?: number;

  @ManyToOne(() => SystemUser, { nullable: true })
  @JoinColumn({ name: 'targetUserId' })
  targetUser?: SystemUser;

  @Column({ nullable: true })
  ipAddress?: string;

  @Column({ nullable: true })
  userAgent?: string;

  @CreateDateColumn()
  createdAt!: Date;
}
