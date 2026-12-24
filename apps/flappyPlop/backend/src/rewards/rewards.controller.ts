import { BadRequestException, Body, ConflictException, Controller, ForbiddenException, Get, Post, Req, UseGuards } from '@nestjs/common';
import { IsIn, IsString, IsUUID } from 'class-validator';
import { UPGRADE_STATS, type UpgradeStat } from '../../../shared';
import { AuthGuard } from '../auth/auth.guard';
import { PlayerRepository, type PlayerProfile } from '../database/contracts';
import { AdmobSsvService } from './admob-ssv.service';

class RewardDto {
  @IsString()
  birdId!: string;

  @IsIn(UPGRADE_STATS)
  stat!: UpgradeStat;
}

class CompleteDto {
  @IsUUID()
  intentId!: string;
}

@Controller('rewards')
export class RewardsController {
  constructor(private readonly repository: PlayerRepository, private readonly admob: AdmobSsvService) {}

  private testAvailable() {
    return process.env.NODE_ENV !== 'production' && process.env.FLAPPY_REWARD_TEST_MODE === 'true';
  }

  @Get('config')
  @UseGuards(AuthGuard)
  config() {
    const configuration = this.admob.configuration();
    const test = this.testAvailable();
    return { data: { mode: test ? 'test' : configuration ? 'admob' : 'unavailable', available: test || Boolean(configuration), adUnitId: test ? undefined : configuration?.adUnitId } };
  }

  @Post('intents')
  @UseGuards(AuthGuard)
  async intent(@Req() request: { player: PlayerProfile }, @Body() body: RewardDto) {
    const configuration = this.admob.configuration();
    const test = this.testAvailable();
    if (!test && !configuration) throw new ConflictException('ADS_UNAVAILABLE');
    const intent = await this.repository.rewardIntent(request.player.id, body.birdId, body.stat);
    return { data: { ...intent, mode: test ? 'test' : 'admob', customData: intent.id, adUnitId: test ? undefined : configuration?.adUnitId } };
  }

  @Get('admob/ssv')
  async callback(@Req() request: { originalUrl: string }) {
    const query = request.originalUrl.slice(request.originalUrl.indexOf('?') + 1);
    const reward = await this.admob.verify(query);
    await this.repository.completeReward(reward.intentId, reward.playerId, reward.transactionId);
    return { data: { accepted: true } };
  }

  @Post('test-complete')
  @UseGuards(AuthGuard)
  async complete(@Req() request: { player: PlayerProfile }, @Body() body: CompleteDto) {
    if (!this.testAvailable()) throw new ForbiddenException('TEST_REWARD_FORBIDDEN');
    return { data: await this.repository.completeReward(body.intentId, request.player.id, `test:${body.intentId}`) };
  }
}
