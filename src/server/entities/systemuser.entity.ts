import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import type { Package } from './package.entity';
import type { Invoice } from './invoice.entity';
import type { Theme } from './theme.entity';
import { SystemUserRole, type CustomDomainStatus } from './enums';

@Entity('system_users')
export class SystemUser {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  @Column({ nullable: true })
  designation?: string;

  @Column({ nullable: true })
  photo?: string;

  @Column({ unique: true })
  email!: string;

  @Column({ nullable: false })
  companyName!: string;

  @Column({ nullable: false })
  companyId!: string;

  @Column({ type: 'varchar', unique: true, nullable: true })
  subdomain!: string | null;

  @Column({ type: 'boolean', default: true })
  subdomainEnabled!: boolean;

  @Column({ type: 'varchar', unique: true, nullable: true })
  customDomain!: string | null;

  @Column({
    type: 'varchar',
    length: 32,
    default: 'pending_dns',
  })
  customDomainStatus!: CustomDomainStatus;

  @Column({ type: 'varchar', nullable: true })
  customDomainVerificationCode!: string | null;

  @Column({ type: 'timestamp', nullable: true, name: 'custom_domain_verified_at' })
  customDomainVerifiedAt!: Date | null;

  @Column({ type: 'timestamp', nullable: true, name: 'ssl_provisioned_at' })
  sslProvisionedAt!: Date | null;

  @Column({ type: 'varchar', nullable: true, name: 'cloudflare_hostname_id' })
  cloudflareHostnameId!: string | null;

  @Column({ nullable: true })
  companyLogo?: string;

  @Column({ nullable: true })
  phone?: string;

  @Column({ nullable: true })
  branchLocation?: string;

  @Column({ nullable: true })
  primaryColor?: string;

  @Column({ nullable: true })
  secondaryColor?: string;

  @Column({ nullable: true })
  passwordHash?: string;

  @Column({ nullable: true })
  passwordSalt?: string;

  @Column({ nullable: true })
  resetPasswordToken?: string;

  @Column({ type: 'timestamp', nullable: true })
  resetPasswordExpires?: Date;

  @Column({ default: true })
  isActive!: boolean;

  @Column('json', { nullable: true })
  paymentInfo?: {
    paymentstatus?: string;
    paymentmethod?: string;
    amount?: number;
    packagename?: string;
  };

  @Column({ nullable: true })
  packageId?: number;

  @ManyToOne('packages', { nullable: true })
  @JoinColumn({ name: 'packageId' })
  package?: Package;

  @Column('int', { nullable: true })
  previousPackageId!: number | null;

  @Column({ nullable: true })
  themeId?: number;

  @ManyToOne('theme', { nullable: true })
  @JoinColumn({ name: 'themeId' })
  theme?: Theme;

  @OneToMany('invoices', (invoice: Invoice) => invoice.customer)
  invoices!: Invoice[];

  @Column('json', { nullable: true })
  pathaoConfig?: {
    clientId?: string;
    clientSecret?: string;
  };

  @Column('json', { nullable: true })
  steadfastConfig?: {
    apiKey?: string;
    secretKey?: string;
  };

  @Column('json', { nullable: true })
  redxConfig?: {
    token?: string;
    sandbox?: boolean;
  };

  @Column('json', { nullable: true })
  notificationConfig?: {
    email?: string;
    whatsapp?: string;
  };

  @Column('json', { nullable: true, default: () => "'[]'" })
  permissions!: string[];

  @Column({
    type: 'enum',
    enum: SystemUserRole,
    default: SystemUserRole.EMPLOYEE,
  })
  role!: SystemUserRole;

  @Column('decimal', { precision: 5, scale: 2, nullable: true })
  resellerCommissionRate?: number | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @DeleteDateColumn({ nullable: true })
  deletedAt?: Date;
}
