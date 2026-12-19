import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from "@nestjs/common";
import { Response } from "express";

const STATUS_CODES: Record<number, string> = {
  400: "VALIDATION_FAILED",
  401: "TOKEN_INVALID",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  413: "PAYLOAD_TOO_LARGE",
  429: "RATE_LIMITED",
  503: "SERVICE_UNAVAILABLE",
};

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = "INTERNAL_ERROR";

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      const message = typeof body === "string"
        ? body
        : (body as { message?: unknown }).message;
      code = typeof message === "string" && /^[A-Z][A-Z0-9_]+$/.test(message)
        ? message
        : STATUS_CODES[status] || "INTERNAL_ERROR";
    } else if (typeof exception === "object" && exception !== null && "status" in exception) {
      const parserStatus = (exception as { status?: unknown }).status;
      if (parserStatus === 400 || parserStatus === 413) {
        status = parserStatus;
        code = STATUS_CODES[status];
      }
    }

    response.status(status).json({ error: { code } });
  }
}
