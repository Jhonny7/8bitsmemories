import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { Request } from "express";
import { AuthPlayer, AuthService } from "./auth.service";

export type AuthRequest = Request & { player: AuthPlayer };

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const match = /^Bearer ([a-f0-9]{64})$/i.exec(request.headers.authorization || "");
    if (!match) {
      throw new UnauthorizedException("TOKEN_INVALID");
    }
    request.player = await this.auth.verify(match[1]);
    return true;
  }
}
