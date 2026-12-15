import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

// Maps to the Addresses table in the migrations (src/database/migrations): the address book of a user
@Entity('Addresses')
export class Address {
  @PrimaryGeneratedColumn()
  id: number;

  // Owner. Every query filters on it, so a user only ever sees their own addresses
  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'varchar', length: 100 })
  recipientName: string;

  @Column({ type: 'varchar', length: 20 })
  phone: string;

  @Column({ type: 'varchar', length: 500 })
  addressLine: string;

  // Pre-selected at checkout. At most one per user (UX_Addresses_userId_default)
  @Column({ type: 'boolean', default: false })
  isDefault: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
