import { ApiProperty } from "@nestjs/swagger";
import { IsDefined, IsObject } from "class-validator";

export class UpdateProgressDto {
  @ApiProperty({ type: "object", additionalProperties: true })
  @IsDefined()
  @IsObject()
  missions!: unknown;
}
