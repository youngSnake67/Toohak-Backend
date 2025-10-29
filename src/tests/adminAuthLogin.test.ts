import { adminAuthRegister, adminAuthLogin } from '../auth';
import { AuthSuccess, ErrorObject } from '../interfaces';
import { ERROR_TYPES } from '../constants';
import { clear } from '../other';

// Define valid user details for registration and successful login tests
const VALID_EMAIL = 'test@example.com';
const VALID_PASSWORD = 'Password123';
const VALID_NAME_FIRST = 'Cristiano';
const VALID_NAME_LAST = 'Ronaldo';

// Define another set of credentials to use for error case testing
const RANDOM_EMAIL = 'imadiff@example.com';
const RANDOM_PASSWORD = 'diffyPassword123';

// Test suite for the adminAuthLogin function
describe('This tests the adminAuthLogin function', () => {
  // Before each test, clear existing data and register a new user
  beforeEach(() => {
    // Clear any existing data to ensure a clean slate for each test
    clear();

    // Register a new user so we have a valid account to test login against
    adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST) as AuthSuccess;
  });

  // Grouping tests for successful login scenarios
  describe('Success cases', () => {
    // Test case: A user provides correct credentials
    test('Matching email and password given', () => {
      // Attempt to log in with the details of the user registered in beforeEach
      const result: AuthSuccess | ErrorObject = adminAuthLogin(VALID_EMAIL, VALID_PASSWORD);

      // Expect the login to be successful and return a session
      expect(result).toStrictEqual({ session: expect.any(String) });
    });
  });

  // Grouping tests for login failure scenarios.
  describe('Error cases', () => {
    // Test case: The provided email is not registered
    test('Email does not exist', () => {
      // Attempt to log in with an email that has not been registered
      const result: AuthSuccess | ErrorObject = adminAuthLogin(RANDOM_EMAIL, VALID_PASSWORD);

      // Expect an error indicating invalid credentials
      expect(result).toStrictEqual({ error: ERROR_TYPES.INVALID_CREDENTIALS, message: expect.any(String) });
    });

    // Test case: The email is correct, but the password is not
    test('Password is not correct for given email', () => {
      // Use the correct email but an incorrect password
      const result: AuthSuccess | ErrorObject = adminAuthLogin(VALID_EMAIL, RANDOM_PASSWORD);

      // Expect an error indicating invalid credentials
      expect(result).toStrictEqual({ error: ERROR_TYPES.INVALID_CREDENTIALS, message: expect.any(String) });
    });

    // Test case: Both the email and password are incorrect
    test('Both email and password are incorrect', () => {
      // Use an unregistered email and a random password
      const result: AuthSuccess | ErrorObject = adminAuthLogin(RANDOM_EMAIL, RANDOM_PASSWORD);

      // Expect an error indicating invalid credentials
      expect(result).toStrictEqual({ error: ERROR_TYPES.INVALID_CREDENTIALS, message: expect.any(String) });
    });
  });
});
