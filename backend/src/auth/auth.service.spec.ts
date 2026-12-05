import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { UsersService } from '../users/users.service.js';

describe('AuthService', () => {
  it('hashes the password and signs a token with the user identity', async () => {
    const user = {
      id: 'user-id',
      name: 'Jane Doe',
      email: 'jane@example.com',
      role: Role.USER,
      createdAt: new Date(),
    };
    const usersService = {
      create: vi.fn().mockResolvedValue(user),
    } as unknown as UsersService;
    const sign = vi.fn().mockReturnValue('signed-token');
    const jwtService = { sign } as unknown as JwtService;
    const authService = new AuthService(usersService, jwtService);
    const dto = { name: user.name, email: user.email, password: 'Password1' } as RegisterDto;

    const result = await authService.register(dto);
    const [[createInput]] = (usersService.create as unknown as ReturnType<typeof vi.fn>).mock
      .calls as [[{ passwordHash: string }]];
    const { passwordHash } = createInput;

    expect(passwordHash).not.toBe(dto.password);
    await expect(bcrypt.compare(dto.password, passwordHash)).resolves.toBe(true);
    expect(sign).toHaveBeenCalledWith({
      sub: user.id,
      role: user.role,
    });
    expect(result).toEqual({ accessToken: 'signed-token', user });
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('logs in with a valid password and excludes passwordHash', async () => {
    const user = {
      id: 'user-id',
      name: 'Jane Doe',
      email: 'jane@example.com',
      role: Role.USER,
      createdAt: new Date(),
    };
    const passwordHash = await bcrypt.hash('Password1', 10);
    const findByEmailWithHash = vi.fn().mockResolvedValue({ ...user, passwordHash });
    const usersService = { create: vi.fn(), findByEmailWithHash } as unknown as UsersService;
    const sign = vi.fn().mockReturnValue('signed-token');
    const authService = new AuthService(usersService, { sign } as unknown as JwtService);

    const result = await authService.login({
      email: user.email,
      password: 'Password1',
    } as LoginDto);

    expect(result).toEqual({ accessToken: 'signed-token', user });
    expect(result).not.toHaveProperty('passwordHash');
    expect(sign).toHaveBeenCalledWith({ sub: user.id, role: user.role });
  });

  it('rejects a wrong password with the standard error', async () => {
    const user = { passwordHash: await bcrypt.hash('Password1', 10) };
    const findByEmailWithHash = vi.fn().mockResolvedValue(user);
    const usersService = { findByEmailWithHash } as unknown as UsersService;
    const authService = new AuthService(
      usersService,
      { sign: vi.fn() } as unknown as JwtService,
    );
    const compare = vi.spyOn(bcrypt, 'compare');

    await expect(
      authService.login({
        email: 'jane@example.com',
        password: 'WrongPassword1',
      } as LoginDto),
    ).rejects.toThrow('Invalid email or password');
    expect(compare).toHaveBeenCalled();
    compare.mockRestore();
  });

  it('rejects an unknown email with the same standard error', async () => {
    const findByEmailWithHash = vi.fn().mockResolvedValue(null);
    const usersService = { findByEmailWithHash } as unknown as UsersService;
    const authService = new AuthService(
      usersService,
      { sign: vi.fn() } as unknown as JwtService,
    );
    const compare = vi.spyOn(bcrypt, 'compare');

    await expect(
      authService.login({
        email: 'unknown@example.com',
        password: 'WrongPassword1',
      } as LoginDto),
    ).rejects.toThrow('Invalid email or password');
    expect(compare).toHaveBeenCalled();
    compare.mockRestore();
  });
});
