import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
} from 'typeorm';
import { User } from './user.entity';
import { ProductEntity } from './product.entity';

@Entity('tbl_cart_products')
export class Cartproduct {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => User, { nullable: true, onDelete: 'CASCADE' })
  user?: User | null;

  @Column({ nullable: true })
  sessionId?: string;

  @ManyToOne(() => ProductEntity, { nullable: false })
  product!: ProductEntity;

  @Column('int')
  quantity!: number;

  @Column('decimal', { precision: 12, scale: 2 })
  unitPrice!: number;

  @Column('decimal', { precision: 12, scale: 2 })
  totalPrice!: number;

  @Column({ type: 'simple-json', nullable: true })
  selectedAttributes?: Record<string, string>;

  @Column({ nullable: false })
  companyId!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @DeleteDateColumn({ nullable: true })
  deletedAt?: Date;
}
