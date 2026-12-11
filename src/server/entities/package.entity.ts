import {
  Column,
  DeleteDateColumn,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { SystemUser } from './systemuser.entity';
import { Theme } from './theme.entity';
import { FeaturePermission } from './enums';

@Entity('packages')
export class Package {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  @Column('text')
  description!: string;

  @Column('decimal', { precision: 10, scale: 2 })
  price!: number;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  discountPrice?: number;

  @Column({ default: false })
  isFeatured!: boolean;

  @Column({ type: 'json', nullable: true })
  features?: FeaturePermission[];

  @Column({ nullable: true })
  themeId?: number;

  @ManyToOne(() => Theme, { nullable: true })
  @JoinColumn({ name: 'themeId' })
  theme?: Theme;

  @OneToMany('system_users', (systemUser: SystemUser) => systemUser.package)
  systemUsers!: SystemUser[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @DeleteDateColumn({ nullable: true })
  deletedAt?: Date;
}
