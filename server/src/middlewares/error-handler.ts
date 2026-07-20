import { Request, Response, NextFunction } from "express";
import { EInternalErrorCode, InternalError } from "../data";
import { LoggerService } from "../services";

export const errorHandler = (
  error: Error,
  _request: Request,
  response: Response,
  _next: NextFunction
) => {
  if (error instanceof InternalError) {
    return response.status(error.code).json({
      error: {
        message: error.message,
        code: error.errCode,
        data: error.data,
      },
    });
  } else {
    LoggerService.instance.error("An internal error occurred", error);
    console.log(error);
    return response.status(500).json({
      error: {
        message: "Internal server error",
        code: EInternalErrorCode.INTERNAL_ERROR,
      },
    });
  }
};
