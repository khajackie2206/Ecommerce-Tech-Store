import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { User } from '../users/user.entity.js';
import { Address } from './address.entity.js';
import { AddressesService, MAX_ADDRESSES } from './addresses.service.js';

describe('AddressesService', () => {
  let service: AddressesService;

  // What the fake database answers. Each test sets the values it needs.
  let addressCount = 0;
  let ownAddress: Partial<Address> | null = null; // findOneBy({ id, userId })
  let newestAddress: Partial<Address> | null = null; // findOne after a delete

  // Every call, in order, so tests can check "clear the old default BEFORE setting the new one"
  const calls: string[] = [];
  const manager = {
    findOne: vi.fn(async (entity: unknown) => {
      calls.push(entity === User ? 'lockUser' : 'findNewest');
      return entity === User ? { id: 'user-1' } : newestAddress;
    }),
    count: vi.fn(async () => addressCount),
    findOneBy: vi.fn(async () => ownAddress),
    find: vi.fn(async () => []),
    create: vi.fn((_entity: unknown, data: object) => data),
    merge: vi.fn((_entity: unknown, target: object, data: object) => ({
      ...target,
      ...data,
    })),
    save: vi.fn(async (data: object) => {
      calls.push('save');
      return { id: 99, ...data };
    }),
    update: vi.fn(async (_entity: unknown, where: object, data: object) => {
      calls.push(`update ${JSON.stringify(where)} ${JSON.stringify(data)}`);
    }),
    delete: vi.fn(async () => {
      calls.push('delete');
    }),
  };
  // transaction(callback) just runs the callback with our fake manager
  const dataSource = {
    manager,
    transaction: vi.fn((callback: (m: typeof manager) => unknown) =>
      callback(manager),
    ),
  };

  const input = {
    recipientName: 'Trần Thị Bình',
    phone: '0901234567',
    addressLine: '12 Nguyễn Huệ, Quận 1, TP.HCM',
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    calls.length = 0;
    addressCount = 0;
    ownAddress = null;
    newestAddress = null;
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AddressesService,
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();
    service = module.get(AddressesService);
  });

  describe('create', () => {
    it('makes the first address the default, even when isDefault is not sent', async () => {
      addressCount = 0;

      const address = await service.create('user-1', input);

      expect(address.isDefault).toBe(true);
      expect(address.userId).toBe('user-1');
    });

    it('adds a later address as a normal one', async () => {
      addressCount = 2;

      const address = await service.create('user-1', input);

      expect(address.isDefault).toBe(false);
      // No default to clear
      expect(manager.update).not.toHaveBeenCalled();
    });

    it('clears the old default before saving a new default address', async () => {
      addressCount = 2;

      await service.create('user-1', { ...input, isDefault: true });

      expect(calls).toEqual([
        'lockUser',
        'update {"userId":"user-1","isDefault":true} {"isDefault":false}',
        'save',
      ]);
    });

    it(`refuses a ${MAX_ADDRESSES + 1}th address with 409 and saves nothing`, async () => {
      addressCount = MAX_ADDRESSES;

      await expect(service.create('user-1', input)).rejects.toThrow(
        ConflictException,
      );
      expect(manager.save).not.toHaveBeenCalled();
    });

    it("locks the user's row first, so two requests at once cannot both pass the limit", async () => {
      addressCount = 1;
      await service.create('user-1', input);

      expect(calls[0]).toBe('lockUser');
      expect(manager.findOne).toHaveBeenCalledWith(User, {
        where: { id: 'user-1' },
        lock: { mode: 'pessimistic_write' },
      });
    });
  });

  describe('update', () => {
    it('changes only the fields that were sent', async () => {
      ownAddress = { id: 7, userId: 'user-1', ...input, isDefault: true };

      const address = await service.update('user-1', 7, {
        phone: '0987654321',
      });

      expect(address).toMatchObject({
        phone: '0987654321',
        recipientName: input.recipientName,
        isDefault: true,
      });
    });

    it("answers 404 for someone else's address and changes nothing", async () => {
      ownAddress = null; // the query filters on userId too, so it finds nothing

      await expect(
        service.update('user-1', 7, { phone: '0987654321' }),
      ).rejects.toThrow(NotFoundException);
      expect(manager.findOneBy).toHaveBeenCalledWith(Address, {
        id: 7,
        userId: 'user-1',
      });
      expect(manager.save).not.toHaveBeenCalled();
    });
  });

  describe('setDefault', () => {
    it('clears the old default, then sets the new one', async () => {
      ownAddress = { id: 7, userId: 'user-1', isDefault: false };

      const address = await service.setDefault('user-1', 7);

      expect(address.isDefault).toBe(true);
      expect(calls).toEqual([
        'lockUser',
        'update {"userId":"user-1","isDefault":true} {"isDefault":false}',
        'update {"id":7} {"isDefault":true}',
      ]);
    });

    it('does nothing when the address already is the default', async () => {
      ownAddress = { id: 7, userId: 'user-1', isDefault: true };

      await service.setDefault('user-1', 7);

      expect(manager.update).not.toHaveBeenCalled();
    });

    it("answers 404 for someone else's address", async () => {
      ownAddress = null;
      await expect(service.setDefault('user-1', 7)).rejects.toThrow(
        NotFoundException,
      );
      expect(manager.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('deleting the default makes the newest remaining address the default', async () => {
      ownAddress = { id: 7, userId: 'user-1', isDefault: true };
      newestAddress = { id: 9, userId: 'user-1', isDefault: false };

      await service.remove('user-1', 7);

      expect(calls).toEqual([
        'lockUser',
        'delete',
        'findNewest',
        'update {"id":9} {"isDefault":true}',
      ]);
    });

    it('deleting the last address leaves no default to set', async () => {
      ownAddress = { id: 7, userId: 'user-1', isDefault: true };
      newestAddress = null;

      await service.remove('user-1', 7);

      expect(manager.update).not.toHaveBeenCalled();
    });

    it('deleting a normal address keeps the current default', async () => {
      ownAddress = { id: 7, userId: 'user-1', isDefault: false };

      await service.remove('user-1', 7);

      expect(calls).toEqual(['lockUser', 'delete']);
    });

    it("answers 404 for someone else's address and deletes nothing", async () => {
      ownAddress = null;
      await expect(service.remove('user-1', 7)).rejects.toThrow(
        NotFoundException,
      );
      expect(manager.delete).not.toHaveBeenCalled();
    });
  });
});
