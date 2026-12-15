import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

// Maps the Settings table (src/database/migrations): one row per shop setting,
// e.g. name = 'zaloUrl', value = 'https://zalo.me/...'.
// Key/value instead of one column per setting: adding a setting needs no ALTER TABLE.
@Entity('Settings')
export class Setting {
  // "key" is a reserved word in SQL Server, so the column is called "name"
  @PrimaryColumn({ type: 'varchar', length: 50 })
  name: string;

  @Column({ type: 'varchar', length: 500, default: '' })
  value: string;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
