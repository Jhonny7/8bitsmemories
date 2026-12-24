import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PlayerRepository } from '../database/contracts';

@Injectable()
export class AuthService {
  constructor(private readonly repository: PlayerRepository) {}

  async verify(token: unknown) {
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) throw new UnauthorizedException('TOKEN_INVALID');
    return this.repository.authenticate(token);
  }
}
