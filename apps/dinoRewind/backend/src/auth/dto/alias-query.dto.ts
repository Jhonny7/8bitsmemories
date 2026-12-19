import { ApiProperty } from "@nestjs/swagger";
import { IsString, MaxLength } from "class-validator";

export class AliasQueryDto {
  @ApiProperty({ maxLength: 100 })
  @IsString()
  @MaxLength(100)
  alias!: string;
}
