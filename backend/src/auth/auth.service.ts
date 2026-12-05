import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { PublicUser, UserWithPasswordHash } from '../users/user.select.js';
import { UsersService } from '../users/users.service.js';

export const PASSWORD_SALT_ROUNDS = 10;
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  'taskflow-dummy-password',
  PASSWORD_SALT_ROUNDS,
);

type AuthResult = {
  accessToken: string;
  user: PublicUser;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResult> {
    const passwordHash = await bcrypt.hash(dto.password, PASSWORD_SALT_ROUNDS);
    const user = await this.usersService.create({
      name: dto.name,
      email: dto.email,
      passwordHash,
    });

    return this.createAuthResult(user);
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const userWithHash = await this.usersService.findByEmailWithHash(dto.email);
    const passwordHash = userWithHash?.passwordHash ?? DUMMY_PASSWORD_HASH;
    const passwordMatches = await bcrypt.compare(dto.password, passwordHash);

    if (userWithHash === null || !passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.createAuthResult(this.toPublicUser(userWithHash));
  }

  private createAuthResult(user: PublicUser): AuthResult {
    const payload = { sub: user.id, role: user.role };

    return {
      accessToken: this.jwtService.sign(payload),
      user,
    };
  }

  private toPublicUser(user: UserWithPasswordHash): PublicUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
  }
}
