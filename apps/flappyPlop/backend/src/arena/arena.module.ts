import { Module } from '@nestjs/common';
import { ArenaGateway } from './arena.gateway';
import { ArenaService } from './arena.service';

@Module({ providers: [ArenaService, ArenaGateway], exports: [ArenaService] })
export class ArenaModule {}
