import { Body, Controller, Delete, Get, HttpCode, Post, Query, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { AuthGuard, AuthRequest } from "./auth.guard";
import { AuthService } from "./auth.service";
import { AliasQueryDto } from "./dto/alias-query.dto";
import { RegisterDto } from "./dto/register.dto";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get("alias-availability")
  async aliasAvailability(@Query() query: AliasQueryDto) {
    return { data: await this.auth.aliasAvailability(query.alias) };
  }

  @Post("register")
  @HttpCode(201)
  async register(@Body() input: RegisterDto) {
    return { data: await this.auth.register(input) };
  }

  @Get("me")
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  me(@Req() request: AuthRequest) {
    return { data: { player: request.player } };
  }

  @Delete("account")
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  async deleteAccount(@Req() request: AuthRequest) {
    return { data: await this.auth.deleteAccount(request.player) };
  }
}
