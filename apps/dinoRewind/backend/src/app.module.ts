import { Controller, Get, Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AuthModule } from "./auth/auth.module";
import { CampaignModule } from "./campaign/campaign.module";
import { DatabaseModule } from "./database/database.module";

@Controller("health")
class HealthController {
  @Get()
  health(): { data: { status: string } } {
    return { data: { status: "ok" } };
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    AuthModule,
    CampaignModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
