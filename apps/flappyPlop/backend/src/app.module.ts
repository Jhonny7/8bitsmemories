import { Controller, Get, Module } from '@nestjs/common';
import { InfrastructureModule } from './infrastructure.module';
import { AuthController } from './auth/auth.controller';
import { ProfileController } from './profile/profile.controller';
import { RewardsController } from './rewards/rewards.controller';
import { ArenaModule } from './arena/arena.module';
import { AdmobSsvService } from './rewards/admob-ssv.service';

@Controller()
class HealthController {
  @Get('health')
  health() {
    return { data: { status: 'ok', testMode: process.env.NODE_ENV === 'test' && process.env.FLAPPY_TEST_SERVER === 'true' } };
  }
}

@Module({ imports: [InfrastructureModule, ArenaModule], controllers: [HealthController, AuthController, ProfileController, RewardsController], providers: [AdmobSsvService] })
export class AppModule {}
