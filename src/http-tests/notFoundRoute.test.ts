import { reqClear, reqGeneric } from './wrappers';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

// Test constants
const GET = 'GET';
const POST = 'POST';
const DELETE = 'DELETE';

const INVALID_ROUTE = '/v1/randominvalid/route';

// Test cases for 404 Route Not Found handler
describe('404 Route Not Found Tests', () => {
  beforeEach(() => {
    reqClear();
  });

  test('Returns 404 for non-existent GET route', () => {
    const res = reqGeneric(GET, INVALID_ROUTE);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.NOT_FOUND);
    expect(res.body).toStrictEqual({
      error: ERROR_TYPES.ROUTE_NOT_FOUND,
      message: expect.any(String)
    });

    const body = res.body as { message: string };

    expect(body.message).toContain(GET);
    expect(body.message).toContain(INVALID_ROUTE);
  });

  test('Returns 404 for non-existent POST route', () => {
    const res = reqGeneric(POST, INVALID_ROUTE, {
      json: { data: 'test' }
    });

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.NOT_FOUND);
    expect(res.body).toStrictEqual({
      error: ERROR_TYPES.ROUTE_NOT_FOUND,
      message: expect.any(String)
    });
    const body = res.body as { message: string };
    expect(body.message).toContain(POST);
    expect(body.message).toContain(INVALID_ROUTE);
  });

  test('Returns 404 for non-existent DELETE route', () => {
    const res = reqGeneric(DELETE, INVALID_ROUTE);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.NOT_FOUND);
    expect(res.body).toStrictEqual({
      error: ERROR_TYPES.ROUTE_NOT_FOUND,
      message: expect.any(String)
    });
    const body = res.body as { message: string };
    expect(body.message).toContain(DELETE);
    expect(body.message).toContain(INVALID_ROUTE);
  });
});
