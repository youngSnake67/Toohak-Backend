import { reqUserDetails, reqAuthRegister, reqAuthLogin, reqClear } from "./wrappers";
import { AuthSuccess, UserDetails } from '../interfaces';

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

      const token = (registrationResult.body as AuthSuccess).token;

      // Pass the token to reqUserDetails
      const detailsRes = reqUserDetails(token);

      // Ensure status code is success
      expect(detailsRes.statusCode).toStrictEqual(200);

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

      const token = (registrationResult.body as AuthSuccess).token;

      // Fetch user details
      let detailsRes = reqUserDetails(token);
      let detailsBody = detailsRes.body as UserDetails;
      expect(detailsBody.user.numSuccessfulLogins).toStrictEqual(1);

      // Call reqAuthLogin() twice
      reqAuthLogin(USER_ONE.email, USER_ONE.password);
      reqAuthLogin(USER_ONE.email, USER_ONE.password);

      // Get new details after login attempts
      detailsRes = reqUserDetails(token);
      detailsBody = detailsRes.body as UserDetails;

      // Total should be 1 (from registration) + 2 (from logins) = 3
      expect(detailsRes.statusCode).toBe(200);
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

      const token = (registrationResult.body as AuthSuccess).token;

      // Fetch user details
      let detailsRes = reqUserDetails(token);
      let detailsBody = detailsRes.body as UserDetails;
      expect(detailsBody.user.numFailedPasswordsSinceLastLogin).toStrictEqual(0);

      // Fail to log in twice with correct email, wrong password
      reqAuthLogin(USER_ONE.email, INCORRECT_PASSWORD1);
      reqAuthLogin(USER_ONE.email, INCORRECT_PASSWORD2);

      // Fetch details after incorrect logins
      detailsRes = reqUserDetails(token);
      detailsBody = detailsRes.body as UserDetails;
      expect(detailsBody.user.numFailedPasswordsSinceLastLogin).toStrictEqual(2);

      // Attempt successful login
      reqAuthLogin(USER_ONE.email, USER_ONE.password);

      // Fetch details after successful login
      detailsRes = reqUserDetails(token);
      detailsBody = detailsRes.body as UserDetails;

      expect(detailsRes.statusCode).toBe(200);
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
      const tokenOne = (registrationResultOne.body as AuthSuccess).token;

      const registrationResultTwo = reqAuthRegister(
        USER_TWO.email,
        USER_TWO.password,
        USER_TWO.nameFirst,
        USER_TWO.nameLast
      );
      const tokenTwo = (registrationResultOne.body as AuthSuccess).token;

      // Do a failed login attempt for User One
      reqAuthLogin(USER_ONE.email, GENERIC_WRONG_PASSWORD);

      const detailsOne = reqUserDetails(tokenOne);
      const detailsTwo = reqUserDetails(tokenTwo);

      // Check that User One's failed login count is 1
      expect(detailsOne.statusCode).toBe(200);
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
      expect(detailsTwo.statusCode).toBe(200);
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
    // UNAUTHORISED for a non-existent token
    test('Returns a 403 error for a non-existent token', () => {
      // Register new user (so the server has at least one user, though not strictly necessary for this test)
      reqAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      );

      // Create a token that is guaranteed to be invalid
      const invalidToken = 'thisIsAnInvalidToken';

      // Get details for this invalid token by sending an HTTP request
      const details = reqUserDetails(invalidToken);

      // Check that the server responded with a 403 Forbidden status code
      expect(details.statusCode).toBe(403);
      // Check that the response body contains the correct error message
      expect(details.body).toStrictEqual({
        error: expect.any(String) // Or a more specific error message if you have one
      });
    });

    // UNAUTHORISED error for token used after calling clear()
    test('Returns a 403 error for a token used after calling clear()', () => {
      // Register new user and get their token from the response body
      const registrationResult = reqAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      );
      const token = (registrationResult.body as AuthSuccess).token;

      // Invalidate all data by sending an HTTP request
      reqClear();

      // Try to use a token that was once valid by sending another HTTP request
      const details = reqUserDetails(token);

      // Check that the server responded with a 403 Forbidden status code
      expect(details.statusCode).toBe(403);
      // Check that the response body contains the correct error message
      expect(details.body).toStrictEqual({
        error: expect.any(String)
      });
    });
  });
});