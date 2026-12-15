import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';
import { User } from '../users/user.entity.js';
import { Address } from './address.entity.js';
import type { CreateAddressDto } from './dto/create-address.dto.js';
import type { UpdateAddressDto } from './dto/update-address.dto.js';

export const MAX_ADDRESSES = 5;

// Address book of the logged-in user. userId always comes from the token,
// and every query filters on it: someone else's address answers 404, as if it did not exist.
@Injectable()
export class AddressesService {
  // DataSource, not a Repository: adding, deleting and changing the default
  // touch several rows and run inside a transaction
  constructor(private readonly dataSource: DataSource) {}

  // Default address first, then newest first
  findMine(userId: string): Promise<Address[]> {
    return this.dataSource.manager.find(Address, {
      where: { userId },
      order: { isDefault: 'DESC', createdAt: 'DESC', id: 'DESC' },
    });
  }

  create(userId: string, dto: CreateAddressDto): Promise<Address> {
    return this.dataSource.transaction(async (manager) => {
      await this.lockUser(manager, userId);

      const count = await manager.count(Address, { where: { userId } });
      if (count >= MAX_ADDRESSES) {
        throw new ConflictException('Mỗi tài khoản lưu tối đa 5 địa chỉ');
      }

      // The first address is always the default: checkout then has one to pre-select
      const isDefault = count === 0 || dto.isDefault === true;
      if (isDefault) await this.clearDefault(manager, userId);

      // Fields listed one by one: only what the DTO allows reaches the database
      const address = manager.create(Address, {
        userId,
        recipientName: dto.recipientName,
        phone: dto.phone,
        addressLine: dto.addressLine,
        isDefault,
      });
      return manager.save(address);
    });
  }

  // Only one row changes: no transaction needed
  async update(
    userId: string,
    id: number,
    dto: UpdateAddressDto,
  ): Promise<Address> {
    const manager = this.dataSource.manager;
    const address = await this.findOwn(manager, userId, id);
    // merge copies the fields that were sent onto the loaded row; the others keep their value
    return manager.save(manager.merge<Address>(Address, address, dto));
  }

  setDefault(userId: string, id: number): Promise<Address> {
    return this.dataSource.transaction(async (manager) => {
      await this.lockUser(manager, userId);
      const address = await this.findOwn(manager, userId, id);
      if (address.isDefault) return address;

      // Order matters: clear the old default FIRST, otherwise for a moment the user
      // would have two defaults and UX_Addresses_userId_default would reject the UPDATE
      await this.clearDefault(manager, userId);
      await manager.update(Address, { id }, { isDefault: true });
      address.isDefault = true;
      return address;
    });
  }

  remove(userId: string, id: number): Promise<void> {
    return this.dataSource.transaction(async (manager) => {
      await this.lockUser(manager, userId);
      const address = await this.findOwn(manager, userId, id);
      await manager.delete(Address, { id });

      // The default was deleted: the newest remaining address takes its place
      if (address.isDefault) {
        const next = await manager.findOne(Address, {
          where: { userId },
          order: { createdAt: 'DESC', id: 'DESC' },
        });
        if (next)
          await manager.update(Address, { id: next.id }, { isDefault: true });
      }
    });
  }

  // { id, userId } together: an id that exists but belongs to someone else is "not found"
  private async findOwn(
    manager: EntityManager,
    userId: string,
    id: number,
  ): Promise<Address> {
    const address = await manager.findOneBy(Address, { id, userId });
    if (!address)
      throw new NotFoundException(`Không tìm thấy địa chỉ id=${id}`);
    return address;
  }

  private clearDefault(manager: EntityManager, userId: string) {
    return manager.update(
      Address,
      { userId, isDefault: true },
      { isDefault: false },
    );
  }

  // SELECT ... FROM "Users" WHERE id = $1 FOR UPDATE.
  // Locks the user's row until the transaction ends, so two requests of the same user
  // run one after the other. Without it, two "add address" requests sent at the same
  // time could both count 4 addresses and both insert: 6 addresses.
  // (Locking the address rows is not enough: a row that does not exist yet cannot be locked.)
  private async lockUser(manager: EntityManager, userId: string) {
    await manager.findOne(User, {
      where: { id: userId },
      lock: { mode: 'pessimistic_write' },
    });
  }
}
