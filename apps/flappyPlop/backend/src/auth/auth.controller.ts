import { Body, ConflictException, Controller, Delete, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import { PlayerRepository, type PlayerProfile } from '../database/contracts';
import { AuthGuard } from './auth.guard';
import { AnonymousDto } from './dto/anonymous.dto';
import { ArenaService } from '../arena/arena.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly repository: PlayerRepository, private readonly arena: ArenaService) {}

  @Get('alias-availability')
  async available(@Query('alias') alias: string) {
    const valid = typeof alias === 'string' && /^[a-zA-Z0-9_.-]{3,20}$/.test(alias);
    return { data: { valid, available: valid && await this.repository.available(alias) } };
  }

  @Post('anonymous')
  async anonymous(@Body() input: AnonymousDto) {
    return { data: await this.repository.anonymous(input.uuid, input.username, input.language) };
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@Req() request: { player: PlayerProfile }) {
    const p = request.player;
    return { data: { id: p.id, alias: p.alias, username: p.alias, language: p.settings.language, anonymous: true } };
  }

  @Delete('account')
  @UseGuards(AuthGuard)
  async remove(@Req() request: { player: PlayerProfile }) {
    if (this.arena.hasActiveMatch(request.player.id)) throw new ConflictException('MATCH_ACTIVE');
    this.arena.leaveQueue(request.player.id);
    await this.repository.delete(request.player.id);
    return { data: { deleted: true } };
  }
}
