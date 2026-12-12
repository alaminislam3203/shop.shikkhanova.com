import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
} from 'typeorm';
import { CategoryEntity } from './category.entity';

@Entity('tbl_products')
export class ProductEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  @Column({ nullable: true })
  name_en?: string;

  @Column({ nullable: true })
  name_bn?: string;

  @Column({ unique: true })
  sku!: string;

  @Column('decimal', { precision: 10, scale: 2 })
  price!: number;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  discountPrice?: number;

  @Column({
    type: 'jsonb',
    nullable: true,
    default: () => "'{}'",
  })
  description?: {
    summary?: string;
    blocks?: Array<{
      id: string;
      type: 'heading' | 'subheading' | 'paragraph' | 'bullet' | 'highlight';
      content: string | string[];
    }>;
  };

  @Column({ type: 'jsonb', nullable: true })
  description_en?: {
    summary?: string;
    blocks?: Array<{
      id: string;
      type: 'heading' | 'subheading' | 'paragraph' | 'bullet' | 'highlight';
      content: string | string[];
    }>;
  };

  @Column({ type: 'jsonb', nullable: true })
  description_bn?: {
    summary?: string;
    blocks?: Array<{
      id: string;
      type: 'heading' | 'subheading' | 'paragraph' | 'bullet' | 'highlight';
      content: string | string[];
    }>;
  };

  @Column({ type: 'simple-json', nullable: true })
  images?: { url: string; alt?: string; isPrimary?: boolean }[];

  @Column({ nullable: true })
  thumbnail?: string;

  @Column({ default: true })
  isActive!: boolean;

  @Column({
    type: 'enum',
    enum: ['draft', 'published', 'trashed'],
    default: 'published',
  })
  status!: 'draft' | 'published' | 'trashed';

  @Column({ default: false })
  isFlashSell!: boolean;

  @Column({ type: 'timestamp', nullable: true })
  flashSellStartTime?: Date;

  @Column({ type: 'timestamp', nullable: true })
  flashSellEndTime?: Date;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  flashSellPrice?: number;

  @Column('int', { default: 0 })
  stock!: number;

  @Column('int', { default: 0 })
  newStock!: number;

  @Column('int', { default: 0 })
  sold!: number;

  @Column('decimal', { precision: 12, scale: 2, default: 0 })
  totalIncome!: number;

  @Column({ default: false })
  isLowStock!: boolean;

  @Column({ type: 'simple-json', nullable: true })
  sizes?: (string | number)[];

  @Column({ type: 'simple-json', nullable: true })
  variantAttributes?: { name: string; values: string[] }[];

  @Column({ type: 'simple-json', nullable: true })
  variants?: {
    attributes: Record<string, string>;
    price?: number;
    stock?: number;
    sku?: string;
  }[];

  @Column({ default: false })
  hasVariants!: boolean;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  weight?: number;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  length?: number;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  breadth?: number;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  width?: number;

  @Column({ default: 'Piece', nullable: true })
  unit?: string;

  @Column({ type: 'varchar', default: 'physical', nullable: true })
  productType?: 'physical' | 'ebook' | 'both';

  @Column({ type: 'jsonb', nullable: true })
  bookMeta?: {
    isBook?: boolean;
    author?: string;
    authorBn?: string;
    publisher?: string;
    isbn?: string;
    edition?: string;
    pages?: number | string;
    language?: string;
    classLevel?: string;
    subject?: string;
    binding?: string;
  };

  @Column({ type: 'text', nullable: true })
  samplePdfUrl?: string;

  @Column({ type: 'text', nullable: true })
  ebookUrl?: string;

  @Column({ nullable: false })
  companyId!: string;

  @Column({ nullable: true })
  resellerId?: number;

  @ManyToOne(() => CategoryEntity, { nullable: false })
  category!: CategoryEntity;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @DeleteDateColumn({ nullable: true })
  deletedAt?: Date | null;
}
