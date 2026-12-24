import { IsIn, IsString, IsUUID, Matches } from 'class-validator';
import { LANGUAGES } from '../../database/contracts';

export class AnonymousDto {
  @IsUUID()
  uuid!: string;

  @IsString()
  @Matches(/^[a-zA-Z0-9_.-]{3,20}$/)
  username!: string;

  @IsIn(LANGUAGES)
  language!: string;
}
