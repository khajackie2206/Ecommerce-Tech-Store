import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { numericTransformer } from '../../common/transformers.js';
import { User } from '../../users/user.entity.js';
import { OrderItem } from './order-item.entity.js';

// The values CK_Orders_status / CK_Orders_paymentMethod allow (Baseline migration)
export const ORDER_STATUSES = [
  'pending', // just placed, waiting for the shop to confirm
  'confirmed',
  'shipping',
  'completed',
  'cancelled',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_METHODS = ['cod', 'bank_transfer'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

// Maps the existing Orders table (src/database/migrations)
@Entity('Orders')
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Short code shown to customers, e.g. TS261108K3P9QZ
  @Column({ type: 'varchar', length: 20, unique: true })
  code: string;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: OrderStatus;

  @Column({ type: 'varchar', length: 20, default: 'cod' })
  paymentMethod: PaymentMethod;

  @Column({
    type: 'decimal',
    precision: 18,
    scale: 2,
    transformer: numericTransformer,
  })
  subtotal: number;

  @Column({
    type: 'decimal',
    precision: 18,
    scale: 2,
    transformer: numericTransformer,
    default: 0,
  })
  shippingFee: number;

  @Column({
    type: 'decimal',
    precision: 18,
    scale: 2,
    transformer: numericTransformer,
  })
  total: number;

  @Column({ type: 'varchar', length: 100 })
  shippingName: string;

  @Column({ type: 'varchar', length: 20 })
  shippingPhone: string;

  @Column({ type: 'varchar', length: 500 })
  shippingAddress: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  note: string | null;

  // cascade insert: saving an Order with items inserts the OrderItems too
  @OneToMany(() => OrderItem, (item) => item.order, { cascade: ['insert'] })
  items: Relation<OrderItem>[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
