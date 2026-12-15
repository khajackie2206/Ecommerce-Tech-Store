import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { numericTransformer } from '../../common/transformers.js';
import { Product } from './product.entity.js';

// Maps the existing ProductVariants table: a buyable option of a product,
// e.g. "256GB - Cam vũ trụ", with its own price and stock.
@Entity('ProductVariants')
export class ProductVariant {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  productId: number;

  // MANY variants belong to ONE product
  @ManyToOne(() => Product, (product) => product.variants, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'productId' })
  product: Relation<Product>;

  @Column({ type: 'varchar', length: 50, unique: true })
  sku: string;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  color: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  storage: string | null;

  // NUMERIC(18,2): money is never stored as FLOAT. The pg driver returns it as a string,
  // numericTransformer turns it back into a number.
  @Column({
    type: 'decimal',
    precision: 18,
    scale: 2,
    transformer: numericTransformer,
  })
  price: number;

  @Column({
    type: 'decimal',
    precision: 18,
    scale: 2,
    transformer: numericTransformer,
    nullable: true,
  })
  salePrice: number | null;

  @Column({ type: 'int', default: 0 })
  stock: number;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
