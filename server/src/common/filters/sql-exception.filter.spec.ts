import type { ArgumentsHost } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { SqlExceptionFilter } from './sql-exception.filter.js';

// Builds the error TypeORM throws, with a fake pg driver error inside
// (code = PostgreSQL SQLSTATE)
function sqlError(code: string, message: string): QueryFailedError {
  return new QueryFailedError(
    'SQL',
    [],
    Object.assign(new Error(message), { code }),
  );
}

describe('SqlExceptionFilter', () => {
  const filter = new SqlExceptionFilter();

  // Fake Express response: records the status and body the filter sends
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({ headers: {} }),
      getResponse: () => ({ status }),
    }),
  } as unknown as ArgumentsHost;

  beforeEach(() => vi.clearAllMocks());

  it('turns a duplicate key (23505) into 409', () => {
    filter.catch(
      sqlError(
        '23505',
        'duplicate key value violates unique constraint "UQ_Brands_slug"',
      ),
      host,
    );
    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Dữ liệu đã tồn tại' }),
    );
  });

  it('turns "row still in use" (23503 on delete) into 409', () => {
    filter.catch(
      sqlError(
        '23503',
        'update or delete on table "Categories" violates foreign key constraint "FK_Products_Categories" on table "Products"',
      ),
      host,
    );
    expect(status).toHaveBeenCalledWith(409);
  });

  it('turns a missing related row (23503 on insert) into 400', () => {
    filter.catch(
      sqlError(
        '23503',
        'insert or update on table "Products" violates foreign key constraint "FK_Products_Brands"',
      ),
      host,
    );
    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Dữ liệu liên quan không tồn tại' }),
    );
  });

  it('turns a CHECK violation (23514) into 400', () => {
    filter.catch(
      sqlError(
        '23514',
        'new row for relation "ProductVariants" violates check constraint "CK_ProductVariants_salePrice"',
      ),
      host,
    );
    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Dữ liệu không hợp lệ' }),
    );
  });

  it('hides unexpected database errors behind a 500', () => {
    filter.catch(sqlError('42P01', 'relation "Foo" does not exist'), host);
    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Lỗi cơ sở dữ liệu' }),
    );
  });
});
