import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { LoginDto } from './login.dto.js';

describe('LoginDto', () => {
  it('normalizes the email without trimming the password', async () => {
    const dto = plainToInstance(LoginDto, {
      email: '  JANE@EXAMPLE.COM  ',
      password: ' Password1 ',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.email).toBe('jane@example.com');
    expect(dto.password).toBe(' Password1 ');
  });

  it.each([
    {},
    { email: 'jane@example.com', password: '' },
    { email: 'jane@example.com', password: 'a'.repeat(73) },
    { email: 123, password: 'Password1' },
    { email: 'jane@example.com', password: 123 },
  ])('rejects invalid input %#', async (input) => {
    await expect(validate(plainToInstance(LoginDto, input))).resolves.not.toHaveLength(0);
  });
});
