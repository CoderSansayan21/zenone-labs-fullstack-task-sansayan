import { ConflictException } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { UsersService } from './users.service.js';
import { publicUserSelect } from './user.select.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('UsersService', () => {
  const user = {
    id: 'user-id',
    name: 'Jane Doe',
    email: 'jane@example.com',
    role: Role.USER,
    createdAt: new Date(),
  };

  it('creates a user with the public select', async () => {
    const create = vi.fn().mockResolvedValue(user);
    const prisma = { user: { create } } as unknown as PrismaService;
    const usersService = new UsersService(prisma);

    await expect(
      usersService.create({
        name: user.name,
        email: user.email,
        passwordHash: 'hash',
      }),
    ).resolves.toEqual(user);
    expect(create).toHaveBeenCalledWith({
      data: { name: user.name, email: user.email, passwordHash: 'hash' },
      select: publicUserSelect,
    });
  });

  it('maps duplicate emails to a conflict exception', async () => {
    const duplicateError = new Prisma.PrismaClientKnownRequestError('duplicate', {
      code: 'P2002',
      clientVersion: '6.19.3',
    });
    const prisma = {
      user: { create: vi.fn().mockRejectedValue(duplicateError) },
    } as unknown as PrismaService;

    await expect(
      new UsersService(prisma).create({
        name: 'Jane Doe',
        email: 'jane@example.com',
        passwordHash: 'hash',
      }),
    ).rejects.toMatchObject({
      constructor: ConflictException,
      message: 'Email already registered',
    });
  });

  it('rethrows non-duplicate Prisma errors', async () => {
    const error = new Error('database unavailable');
    const prisma = {
      user: { create: vi.fn().mockRejectedValue(error) },
    } as unknown as PrismaService;

    await expect(
      new UsersService(prisma).create({
        name: 'Jane Doe',
        email: 'jane@example.com',
        passwordHash: 'hash',
      }),
    ).rejects.toBe(error);
  });
});
