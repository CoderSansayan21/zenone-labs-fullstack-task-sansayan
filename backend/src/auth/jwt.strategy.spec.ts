import { ConfigService } from '@nestjs/config';
import { Role } from '@prisma/client';
import { JwtStrategy } from './jwt.strategy.js';
import { UsersService } from '../users/users.service.js';

describe('JwtStrategy', () => {
  const user = {
    id: 'user-id',
    name: 'Jane Doe',
    email: 'jane@example.com',
    role: Role.USER,
    createdAt: new Date(),
  };

  function createStrategy(findById: UsersService['findById']) {
    const configService = {
      getOrThrow: vi.fn().mockReturnValue('a'.repeat(32)),
    } as unknown as ConfigService;
    return new JwtStrategy(configService, { findById } as UsersService);
  }

  it('returns the current database user', async () => {
    const findById = vi.fn().mockResolvedValue(user);
    const result = await createStrategy(findById).validate({
      sub: user.id,
      role: Role.ADMIN,
    });

    expect(findById).toHaveBeenCalledWith(user.id);
    expect(result).toBe(user);
  });

  it('rejects a token for a deleted user', async () => {
    const findById = vi.fn().mockResolvedValue(null);

    await expect(
      createStrategy(findById).validate({ sub: 'missing-id', role: Role.USER }),
    ).rejects.toThrow('Unauthorized');
  });
});
