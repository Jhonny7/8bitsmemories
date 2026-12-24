import { BadRequestException, Body, Controller, Get, Patch, Query, Req, UseGuards } from '@nestjs/common';
import { BIRDS, SCENARIOS } from '../../../shared';
import { AuthGuard } from '../auth/auth.guard';
import { PlayerRepository, type PlayerProfile, type RankingQuery } from '../database/contracts';
import { SettingsDto } from './settings.dto';

@Controller()
export class ProfileController {
  constructor(private readonly repository: PlayerRepository) {}

  @Get('profile')
  @UseGuards(AuthGuard)
  async profile(@Req() request: { player: PlayerProfile }) {
    return { data: await this.repository.profile(request.player.id) };
  }

  @Patch('profile/settings')
  @UseGuards(AuthGuard)
  async settings(@Req() request: { player: PlayerProfile }, @Body() settings: SettingsDto) {
    return { data: await this.repository.settings(request.player.id, settings) };
  }

  @Get('ranking')
  async ranking(@Query() query: Record<string, string>) {
    if (Object.keys(query).some((k) => !['kind', 'period', 'page', 'scenarioId', 'birdId'].includes(k))) throw new BadRequestException('RANKING_INVALID');
    const kind = query.kind || 'rating';
    const period = query.period || 'all';
    const page = Number(query.page || 1);
    if (!['rating', 'best', 'wins'].includes(kind) || !['all', 'daily', 'weekly'].includes(period) || !Number.isSafeInteger(page) || page < 1 || page > 10000) throw new BadRequestException('RANKING_INVALID');
    if (query.birdId && !BIRDS.some((b) => b.id === query.birdId)) throw new BadRequestException('BIRD_INVALID');
    if (query.scenarioId && !SCENARIOS.some((s) => s.id === query.scenarioId)) throw new BadRequestException('SCENARIO_INVALID');
    return { data: await this.repository.ranking({ kind, period, page, birdId: query.birdId, scenarioId: query.scenarioId } as RankingQuery) };
  }
}
