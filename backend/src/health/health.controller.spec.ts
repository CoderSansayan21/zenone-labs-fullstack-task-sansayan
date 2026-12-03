import { ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { HealthController } from './health.controller.js';

describe('HealthController', () => {
  it('returns ok when the database query succeeds', async () => {
    const queryRaw = vi.fn().mockResolvedValue([{ '?column?': 1 }]);
    const controller = new HealthController({ $queryRaw: queryRaw } as unknown as PrismaService);

    await expect(controller.getHealth()).resolves.toEqual({ status: 'ok' });
    expect(queryRaw).toHaveBeenCalledOnce();
  });

  it('throws ServiceUnavailableException when the database query fails', async () => {
    const queryRaw = vi.fn().mockRejectedValue(new Error('connection failed'));
    const controller = new HealthController({ $queryRaw: queryRaw } as unknown as PrismaService);

    await expect(controller.getHealth()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
