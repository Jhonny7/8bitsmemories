import { ArgumentsHost, BadRequestException, ValidationPipe } from "@nestjs/common";
import { RegisterDto } from "../auth/dto/register.dto";
import { UpdateProgressDto } from "../campaign/dto/update-progress.dto";
import { ApiExceptionFilter } from "./api-exception.filter";

describe("HTTP boundaries", () => {
  const validation = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    forbidUnknownValues: true,
    transform: true,
  });

  it("transforms a valid registration DTO and trims its alias", async () => {
    const value = await validation.transform({ alias: "  Chrono  " }, {
      type: "body",
      metatype: RegisterDto,
    });
    expect(value).toEqual({ alias: "Chrono" });
  });

  it.each([
    { alias: "Chrono", token: "injected" },
    { alias: 12345 },
    { alias: "" },
    {},
  ])("rejects malformed or extra registration fields %#", async (input) => {
    await expect(validation.transform(input, {
      type: "body",
      metatype: RegisterDto,
    })).rejects.toThrow(BadRequestException);
  });

  it.each([
    {},
    { missions: [] },
    { missions: null },
    { missions: {}, playerId: "another-player" },
  ])("rejects malformed or extra synchronization fields %#", async (input) => {
    await expect(validation.transform(input, {
      type: "body",
      metatype: UpdateProgressDto,
    })).rejects.toThrow(BadRequestException);
  });

  it("keeps internal exceptions and database details out of the response", () => {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({ getResponse: () => ({ status }) }),
    } as unknown as ArgumentsHost;
    new ApiExceptionFilter().catch(new Error("database credential or SQL internals"), host);
    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({ error: { code: "INTERNAL_ERROR" } });
  });

  it("passes explicit domain codes through the error envelope", () => {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({ getResponse: () => ({ status }) }),
    } as unknown as ArgumentsHost;
    new ApiExceptionFilter().catch(new BadRequestException("PROGRESS_INVALID"), host);
    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({ error: { code: "PROGRESS_INVALID" } });
  });
});
