import { IsBoolean, IsIn, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { LANGUAGES } from '../database/contracts';

export class SettingsDto {
  @IsOptional()
  @IsIn(LANGUAGES)
  language?: string;

  @IsOptional()
  @IsIn([1, 1.15, 1.3])
  fontSize?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  soundVolume?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  musicVolume?: number;

  @IsOptional()
  @IsBoolean()
  vibration?: boolean;
}
