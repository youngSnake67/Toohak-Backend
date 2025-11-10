import { reqGenericRaw } from './wrappers';
import { HTTP_STATUS } from '../constants';

// Test cases for root path redirect
describe('GET / - Root Redirect', () => {
  test('Root path redirects to /docs', () => {
    const res = reqGenericRaw('GET', '/');

    // Verify the final response is successful
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
    
    // The body should contain swagger UI HTML content
    const body = res.body as string;
    expect(body).toContain('swagger');
  });
});
