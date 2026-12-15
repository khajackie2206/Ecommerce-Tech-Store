import {
  BadRequestException,
  Catch,
  ConflictException,
  HttpException,
  InternalServerErrorException,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { sendHttpError } from './http-exception.filter.js';

// PostgreSQL error codes (SQLSTATE) we turn into friendly HTTP errors
// https://www.postgresql.org/docs/current/errcodes-appendix.html
const UNIQUE_VIOLATION = '23505'; // UNIQUE constraint / unique index
const FOREIGN_KEY_VIOLATION = '23503';
const CHECK_VIOLATION = '23514';

// Runs whenever a database query fails anywhere in the app.
// Without it the client gets "500 Internal server error" for every database problem.
@Catch(QueryFailedError)
export class SqlExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(SqlExceptionFilter.name);

  catch(exception: QueryFailedError, host: ArgumentsHost): void {
    // Same body as NestJS's own errors: { message, error, statusCode },
    // translated to English when the client asks for it
    sendHttpError(host, this.toHttpException(exception));
  }

  private toHttpException(exception: QueryFailedError): HttpException {
    // The pg driver puts the SQLSTATE code in driverError.code
    const driverError = exception.driverError as {
      code?: string;
      message?: string;
    };
    const sqlMessage = driverError.message ?? '';

    switch (driverError.code) {
      case UNIQUE_VIOLATION:
        return new ConflictException('Dữ liệu đã tồn tại');
      case FOREIGN_KEY_VIOLATION:
        // Same code for two cases: read the message to tell them apart
        if (sqlMessage.startsWith('update or delete on table')) {
          // DELETE of a row other rows still point to (a category with products)
          return new ConflictException(
            'Không thể xoá vì dữ liệu đang được sử dụng',
          );
        }
        // INSERT/UPDATE pointing to a row that does not exist (categoryId = 999)
        return new BadRequestException('Dữ liệu liên quan không tồn tại');
      case CHECK_VIOLATION:
        // CHECK constraint, e.g. salePrice greater than price
        return new BadRequestException('Dữ liệu không hợp lệ');
    }

    // Unexpected: log everything for developers, reveal nothing to the client
    this.logger.error(exception.message, exception.stack);
    return new InternalServerErrorException('Lỗi cơ sở dữ liệu');
  }
}
