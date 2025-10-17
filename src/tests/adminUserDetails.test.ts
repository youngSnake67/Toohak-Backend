import { adminUserDetails, adminAuthRegister, adminAuthLogin } from '../auth';
import { ErrorObject, UserDetails } from '../interfaces';
import { clear } from '../other';

// Type alias for success object
type AuthSuccessV1 = { userId: number };

// Test data variables
const USER_ONE = {
  email: 'john.doe@email.com',
  password: 'iMaPassword1',
  nameFirst: 'John',
  nameLast: 'Doe',
};
const USER_ONE_FULL_NAME = `${USER_ONE.nameFirst} ${USER_ONE.nameLast}`;

// User Two Details
const USER_TWO = {
  email: 'jane.doe@email.com',
  password: 'iMNOTaPassword1',
  nameFirst: 'Jane',
  nameLast: 'Doe',
};
const USER_TWO_FULL_NAME = `${USER_TWO.nameFirst} ${USER_TWO.nameLast}`;

// Incorrect Passwords for testing failed logins
const INCORRECT_PASSWORD1 = 'iMaPassword2';
const INCORRECT_PASSWORD2 = 'a';
const GENERIC_WRONG_PASSWORD = 'wrongPassword';

// Test cases for adminUserDetails function
describe('adminUserDetails', () => {
  // Reset the state of the application
  beforeEach(() => {
    clear();
  });

  // Success Case Tests
  describe('Success Case Tests', () => {
    // Basic retrieval with correct details
    test('Returns the correct user details immediately after registration', () => {
      // Register new user
      const registrationResult = adminAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      ) as AuthSuccessV1;

      // Pass the userId to adminUserDetails
      const details = adminUserDetails(registrationResult.userId) as UserDetails;

      // Check that result is what we expect
      expect(details).toStrictEqual({
        user: {
          userId: registrationResult.userId,
          name: USER_ONE_FULL_NAME,
          email: USER_ONE.email,
          numSuccessfulLogins: 1,
          numFailedPasswordsSinceLastLogin: 0
        }
      });
    });

    // Correct numSuccessfulLogins Count
    test('Correctly increments numSuccessfulLogins after multiple logins', () => {
      // Register new user
      const registrationResult = adminAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      ) as AuthSuccessV1;

      // Fetch user details
      let details = adminUserDetails(registrationResult.userId) as UserDetails;
      expect(details.user.numSuccessfulLogins).toStrictEqual(1);

      // Call adminAuthLogin() twice
      adminAuthLogin(USER_ONE.email, USER_ONE.password);
      adminAuthLogin(USER_ONE.email, USER_ONE.password);

      // Get new details after login attempts
      details = adminUserDetails(registrationResult.userId) as UserDetails;

      // Total should be 1 (from registration) + 2 (from logins) = 3
      expect(details.user.numSuccessfulLogins).toStrictEqual(3);
    });

    // Correct numFailedPasswordsSinceLastLogin tracking & reset
    test('Tracks failed login attempts and resets the count on successful login', () => {
      // Register new user
      const registrationResult = adminAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      ) as AuthSuccessV1;

      // Fetch user details
      let details = adminUserDetails(registrationResult.userId) as UserDetails;
      expect(details.user.numFailedPasswordsSinceLastLogin).toStrictEqual(0);

      // Fail to log in twice with correct email, wrong password
      adminAuthLogin(USER_ONE.email, INCORRECT_PASSWORD1);
      adminAuthLogin(USER_ONE.email, INCORRECT_PASSWORD2);

      // Fetch details after incorrect logins
      details = adminUserDetails(registrationResult.userId) as UserDetails;
      expect(details.user.numFailedPasswordsSinceLastLogin).toStrictEqual(2);

      // Attempt successful login
      adminAuthLogin(USER_ONE.email, USER_ONE.password);

      // Fetch details after successful login
      details = adminUserDetails(registrationResult.userId) as UserDetails;
      expect(details.user.numFailedPasswordsSinceLastLogin).toStrictEqual(0);
    });

    // Data isolation between users
    test('Maintains data isolation between different users', () => {
      // Create two new users
      const registrationResultOne = adminAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      ) as AuthSuccessV1;

      const registrationResultTwo = adminAuthRegister(
        USER_TWO.email,
        USER_TWO.password,
        USER_TWO.nameFirst,
        USER_TWO.nameLast
      ) as AuthSuccessV1;

      // Do a failed login attempt for User One
      adminAuthLogin(USER_ONE.email, GENERIC_WRONG_PASSWORD);

      const detailsOne = adminUserDetails(registrationResultOne.userId) as UserDetails;
      const detailsTwo = adminUserDetails(registrationResultTwo.userId) as UserDetails;

      // Check that User One's failed login count is 1
      expect(detailsOne).toStrictEqual({
        user: {
          userId: registrationResultOne.userId,
          name: USER_ONE_FULL_NAME,
          email: USER_ONE.email,
          numSuccessfulLogins: 1,
          numFailedPasswordsSinceLastLogin: 1
        }
      });

      // Check that User Two's stats are unaffected
      expect(detailsTwo).toStrictEqual({
        user: {
          userId: registrationResultTwo.userId,
          name: USER_TWO_FULL_NAME,
          email: USER_TWO.email,
          numSuccessfulLogins: 1,
          numFailedPasswordsSinceLastLogin: 0
        }
      });
    });
  });

  // Error Case Tests
  describe('Error Case Tests', () => {
    // UNAUTHORISED for a non-existent userId
    test('Returns an UNAUTHORISED error for a non-existent userId', () => {
      // Register new user
      const registrationResult = adminAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      ) as AuthSuccessV1;

      // Create Id that is guaranteed to be invalid
      const invalidUserId = registrationResult.userId + 1;

      // Get details for this invalid id
      const details = adminUserDetails(invalidUserId) as ErrorObject;

      // Check error type is correct
      expect(details.error).toBe('UNAUTHORISED');
    });

    // UNAUTHORISED error for userId used after calling clear()
    test('Returns an UNAUTHORISED error for a userId used after calling clear()', () => {
      // Register new user
      const registrationResult = adminAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      ) as AuthSuccessV1;

      // Invalidate all data
      clear();

      // Try to use id that was once valid
      const details = adminUserDetails(registrationResult.userId) as ErrorObject;

      expect(details.error).toBe('UNAUTHORISED');
    });
  });
});
