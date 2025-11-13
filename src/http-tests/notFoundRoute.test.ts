import { reqClear, reqGeneric } from './wrappers';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

// Test cases for 404 Route Not Found handler
describe('404 Route Not Found Tests', () => {
  beforeEach(() => {
    reqClear();
  });

  test('Returns 404 for non-existent GET route', () => {
    const res = reqGeneric('GET', '/v1/nonexistent/route');

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.NOT_FOUND);
    expect(res.body).toStrictEqual({
      error: ERROR_TYPES.ROUTE_NOT_FOUND,
      message: expect.any(String)
    });
    const body = res.body as { message: string };
    expect(body.message).toContain('GET');
    expect(body.message).toContain('/v1/nonexistent/route');
  });

  test('Returns 404 for non-existent POST route', () => {
    const res = reqGeneric('POST', '/v1/invalid/endpoint', {
      json: { data: 'test' }
    });

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.NOT_FOUND);
    expect(res.body).toStrictEqual({
      error: ERROR_TYPES.ROUTE_NOT_FOUND,
      message: expect.any(String)
    });
    const body = res.body as { message: string };
    expect(body.message).toContain('POST');
    expect(body.message).toContain('/v1/invalid/endpoint');
  });

  test('Returns 404 for non-existent DELETE route', () => {
    const res = reqGeneric('DELETE', '/v1/fake/delete/route');

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.NOT_FOUND);
    expect(res.body).toStrictEqual({
      error: ERROR_TYPES.ROUTE_NOT_FOUND,
      message: expect.any(String)
    });
    const body = res.body as { message: string };
    expect(body.message).toContain('DELETE');
    expect(body.message).toContain('/v1/fake/delete/route');
  });
});
