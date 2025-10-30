import { reqUserDetails, reqAuthRegister, reqAuthLogin, reqClear } from './wrappers';
import { AuthSuccess, UserDetails } from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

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

// Test cases for GET /v1/admin/user/details
describe('GET /v1/admin/user/details: reqUserDetails', () => {
  // Reset the state of the application
  beforeEach(() => {
    reqClear();
  });

  // Success Case Tests
  describe('Success Case Tests', () => {
    // Basic retrieval with correct details
    test('Returns the correct user details immediately after registration', () => {
      // Register new user
      const registrationResult = reqAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      );

      const session = (registrationResult.body as AuthSuccess).session;

      // Pass the session to reqUserDetails
      const detailsRes = reqUserDetails(session);

      // Ensure status code is success
      expect(detailsRes.statusCode).toStrictEqual(HTTP_STATUS.OK);

      // Check that result is what we expect
      expect(detailsRes.body).toStrictEqual({
        user: {
          userId: expect.any(Number),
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
      const registrationResult = reqAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      );

      const session = (registrationResult.body as AuthSuccess).session;

      // Fetch user details
      let detailsRes = reqUserDetails(session);
      let detailsBody = detailsRes.body as UserDetails;
      expect(detailsBody.user.numSuccessfulLogins).toStrictEqual(1);

      // Call reqAuthLogin() twice
      reqAuthLogin(USER_ONE.email, USER_ONE.password);
      reqAuthLogin(USER_ONE.email, USER_ONE.password);

      // Get new details after login attempts
      detailsRes = reqUserDetails(session);
      detailsBody = detailsRes.body as UserDetails;

      // Total should be 1 (from registration) + 2 (from logins) = 3
      expect(detailsRes.statusCode).toBe(HTTP_STATUS.OK);
      expect(detailsBody.user.numSuccessfulLogins).toStrictEqual(3);
    });

    // Correct numFailedPasswordsSinceLastLogin tracking & reset
    test('Tracks failed login attempts and resets the count on successful login', () => {
      // Register new user
      const registrationResult = reqAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      );

      const session = (registrationResult.body as AuthSuccess).session;

      // Fetch user details
      let detailsRes = reqUserDetails(session);
      let detailsBody = detailsRes.body as UserDetails;
      expect(detailsBody.user.numFailedPasswordsSinceLastLogin).toStrictEqual(0);

      // Fail to log in twice with correct email, wrong password
      reqAuthLogin(USER_ONE.email, INCORRECT_PASSWORD1);
      reqAuthLogin(USER_ONE.email, INCORRECT_PASSWORD2);

      // Fetch details after incorrect logins
      detailsRes = reqUserDetails(session);
      detailsBody = detailsRes.body as UserDetails;
      expect(detailsBody.user.numFailedPasswordsSinceLastLogin).toStrictEqual(2);

      // Attempt successful login
      reqAuthLogin(USER_ONE.email, USER_ONE.password);

      // Fetch details after successful login
      detailsRes = reqUserDetails(session);
      detailsBody = detailsRes.body as UserDetails;

      expect(detailsRes.statusCode).toBe(HTTP_STATUS.OK);
      expect(detailsBody.user.numFailedPasswordsSinceLastLogin).toStrictEqual(0);
    });

    // Data isolation between users
    test('Maintains data isolation between different users', () => {
      // Create two new users
      const registrationResultOne = reqAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      );
      const sessionOne = (registrationResultOne.body as AuthSuccess).session;

      const registrationResultTwo = reqAuthRegister(
        USER_TWO.email,
        USER_TWO.password,
        USER_TWO.nameFirst,
        USER_TWO.nameLast
      );
      const sessionTwo = (registrationResultTwo.body as AuthSuccess).session;

      // Do a failed login attempt for User One
      reqAuthLogin(USER_ONE.email, GENERIC_WRONG_PASSWORD);

      const detailsOne = reqUserDetails(sessionOne);
      const detailsTwo = reqUserDetails(sessionTwo);

      // Check that User One's failed login count is 1
      expect(detailsOne.statusCode).toBe(HTTP_STATUS.OK);
      expect(detailsOne.body).toStrictEqual({
        user: {
          userId: expect.any(Number),
          name: USER_ONE_FULL_NAME,
          email: USER_ONE.email,
          numSuccessfulLogins: 1,
          numFailedPasswordsSinceLastLogin: 1
        }
      });

      // Check that User Two's stats are unaffected
      expect(detailsTwo.statusCode).toBe(HTTP_STATUS.OK);
      expect(detailsTwo.body).toStrictEqual({
        user: {
          userId: expect.any(Number),
          name: USER_TWO_FULL_NAME,
          email: USER_TWO.email,
          numSuccessfulLogins: 1,
          numFailedPasswordsSinceLastLogin: 0
        }
      });
    });
  });

  describe('Error Case Tests', () => {
    // Missing session header should return UNAUTHORISED
    test('Returns UNAUTHORISED when session header is missing', () => {
      // Call the route wrapper with an empty string to simulate a missing header
      const details = reqUserDetails('');

      expect(details.statusCode).toBe(HTTP_STATUS.UNAUTHORISED);
      expect(details.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });
    
    // UNAUTHORISED for a non-existent token
    test('Returns a 401 error for a non-existent session', () => {
      // Register new user (so the server has at least one user, though not strictly necessary for this test)
      reqAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      );

      // Create a session that is guaranteed to be invalid
      const invalidSession = 'thisIsAnInvalidSession';

      // Get details for this invalid session by sending an HTTP request
      const details = reqUserDetails(invalidSession);

      // Check that the server responded with a 401 Unauthorized status code
      expect(details.statusCode).toBe(HTTP_STATUS.UNAUTHORISED);
      // Check that the response body contains the correct error message
      expect(details.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });

    // UNAUTHORISED error for token used after calling clear()
    test('Returns a 401 error for a session used after calling clear()', () => {
      // Register new user and get their session from the response body
      const registrationResult = reqAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      );
      const session = (registrationResult.body as AuthSuccess).session;

      // Invalidate all data by sending an HTTP request
      reqClear();

      // Try to use a session that was once valid by sending another HTTP request
      const details = reqUserDetails(session);

      // Check that the server responded with a 401 Unauthorized status code
      expect(details.statusCode).toBe(HTTP_STATUS.UNAUTHORISED);
      // Check that the response body contains the correct error message
      expect(details.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });
  });
});
