import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RegisterDto } from './register.dto.js';

describe('RegisterDto', () => {
  it('normalizes valid names and email addresses', async () => {
    const dto = plainToInstance(RegisterDto, {
      name: '  Jane Doe  ',
      email: '  JANE@EXAMPLE.COM  ',
      password: 'Password1',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.name).toBe('Jane Doe');
    expect(dto.email).toBe('jane@example.com');
  });

  it.each(['short', 'onlyletters', '12345678', 'a'.repeat(73)])(
    'rejects invalid password %j',
    async (password) => {
      const dto = plainToInstance(RegisterDto, {
        name: 'Jane Doe',
        email: 'jane@example.com',
        password,
      });

      await expect(validate(dto)).resolves.not.toHaveLength(0);
    },
  );

  it('rejects missing fields and non-string values', async () => {
    const invalidInputs = [
      {},
      { name: 123, email: 'jane@example.com', password: 'Password1' },
      { name: 'Jane Doe', email: 123, password: 'Password1' },
      { name: 'Jane Doe', email: 'jane@example.com', password: 123 },
    ];

    for (const input of invalidInputs) {
      await expect(validate(plainToInstance(RegisterDto, input))).resolves.not.toHaveLength(0);
    }
  });

  it('rejects role as a non-whitelisted field', async () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });

    await expect(
      pipe.transform(
        {
          name: 'Jane Doe',
          email: 'jane@example.com',
          password: 'Password1',
          role: 'ADMIN',
        },
        { type: 'body', metatype: RegisterDto, data: '' },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
