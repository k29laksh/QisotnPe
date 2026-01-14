import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { LoginDto, LoginResponseDto } from './dto/auth.dto';
import { ConfigService } from '@nestjs/config';

// Hardcoded user for testing purposes
const HARDCODED_USER = {
  id: '1',
  username: 'admin',
  // Password: admin123 (hashed with bcrypt)
  password: '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZRGdjGj/n3.mvcVWprJpf0vCLNiia',
};

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async validateUser(username: string, password: string): Promise<any> {
    if (username !== HARDCODED_USER.username) {
      return null;
    }

    // For simplicity, also accept plaintext comparison for 'admin123'
    const isPlainMatch = password === 'admin123';
    const isHashMatch = await bcrypt.compare(password, HARDCODED_USER.password);

    if (isPlainMatch || isHashMatch) {
      return { id: HARDCODED_USER.id, username: HARDCODED_USER.username };
    }

    return null;
  }

  async login(loginDto: LoginDto): Promise<LoginResponseDto> {
    const user = await this.validateUser(loginDto.username, loginDto.password);

    if (!user) {
      throw new UnauthorizedException('Invalid username or password');
    }

    const payload = { sub: user.id, username: user.username };

    return {
      access_token: this.jwtService.sign(payload),
      token_type: 'Bearer',
      expires_in: this.configService.get('JWT_EXPIRES_IN') || '24h',
    };
  }
}
