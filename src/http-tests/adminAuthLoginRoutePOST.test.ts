import { reqAuthRegister, reqAuthLogin, reqClear } from './wrappers';
import { AuthSuccess } from '../interfaces';

// Test variables
const VALID_EMAIL = 'test@example.com';
const VALID_PASSWORD = 'Password123';
const VALID_NAME_FIRST = 'Cristiano';
const VALID_NAME_LAST = 'Ronaldo';

const RANDOM_EMAIL = 'imadiff@example.com';
const RANDOM_PASSWORD = 'diffyPassword123';

describe('POST /v1/admin/auth/login: reqAuthLogin', () => {

  beforeEach(() => {
    // Clear all existing data
    reqClear();

    // Register a user for successful login tests
    reqAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      VALID_NAME_FIRST,
      VALID_NAME_LAST
    );
  });

  describe('Success cases', () => {
    test('User can log in with correct email and password', () => {
      const res = reqAuthLogin(VALID_EMAIL, VALID_PASSWORD);

      // Success status
      expect(res.statusCode).toBe(200);

      // Response body should contain a session
      expect(res.body).toMatchObject({
        session: expect.any(String),
      });
    });
  });

  describe('Error cases', () => {
    test('Login fails if email does not exist', () => {
      const res = reqAuthLogin(RANDOM_EMAIL, VALID_PASSWORD);

      expect(res.statusCode).toBe(400);
      expect(res.body).toStrictEqual({
        error: 'INVALID_CREDENTIALS',
        message: expect.any(String),
      });
    });

    test('Login fails if password is incorrect', () => {
      const res = reqAuthLogin(VALID_EMAIL, RANDOM_PASSWORD);

      expect(res.statusCode).toBe(400);
      expect(res.body).toStrictEqual({
        error: 'INVALID_CREDENTIALS',
        message: expect.any(String),
      });
    });

    test('Login fails if both email and password are incorrect', () => {
      const res = reqAuthLogin(RANDOM_EMAIL, RANDOM_PASSWORD);

      expect(res.statusCode).toBe(400);
      expect(res.body).toStrictEqual({
        error: 'INVALID_CREDENTIALS',
        message: expect.any(String),
      });
    });
  });

});
