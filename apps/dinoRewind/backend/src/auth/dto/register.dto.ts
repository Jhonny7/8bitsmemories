import { Transform } from "class-transformer";
import { IsString, Matches } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class RegisterDto {
  @ApiProperty({ minLength: 3, maxLength: 20, pattern: "^[A-Za-z0-9_.-]{3,20}$" })
  @Transform(({ value }: { value: unknown }) => typeof value === "string" ? value.trim() : value)
  @IsString()
  @Matches(/^[A-Za-z0-9_.-]{3,20}$/, { message: "ALIAS_INVALID" })
  alias!: string;
}
