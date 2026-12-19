import { Body, Controller, Get, Put, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { AuthGuard, AuthRequest } from "../auth/auth.guard";
import { CampaignService } from "./campaign.service";
import { UpdateProgressDto } from "./dto/update-progress.dto";

@ApiTags("campaign")
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller("campaign/progress")
export class CampaignController {
  constructor(private readonly campaign: CampaignService) {}

  @Get()
  async progress(@Req() request: AuthRequest) {
    return { data: { missions: await this.campaign.getProgress(request.player.id) } };
  }

  @Put()
  async update(@Req() request: AuthRequest, @Body() body: UpdateProgressDto) {
    return { data: { missions: await this.campaign.updateProgress(request.player.id, body.missions) } };
  }
}
