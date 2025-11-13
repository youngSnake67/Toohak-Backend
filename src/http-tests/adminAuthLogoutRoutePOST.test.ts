import { reqAuthRegister, reqAuthLogin, reqAuthLogout, reqQuizCreate, reqUserDetails, reqClear, reqUserDetailsUpdate } from './wrappers';
import { AuthSuccess } from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

// Test variables
const VALID_EMAIL = 'test@example.com';
const VALID_PASSWORD = 'Password123';
const VALID_NAME_FIRST = 'John';
const VALID_NAME_LAST = 'Smith';
const QUIZ_DESCRIPTION = 'A very important quiz description';
const QUIZ_NAME = 'Quiz name';

const VALID_EMAIL2 = 'second@example.com';
const VALID_NAME_FIRST2 = 'Lionel';
const VALID_NAME_LAST2 = 'Pessi';

const BAD_SESSION = 'averybadsession';
const EMPTY_STRING = '';

describe('POST /v1/admin/auth/logout: reqAuthLogout', () => {
  beforeEach(() => {
    // Reset application before each test
    reqClear();
  });

  describe('Success cases', () => {
    test('User can log out successfully and session becomes invalid', () => {
      // Register admin user
      reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);

      // Login admin user
      const loginRes = reqAuthLogin(VALID_EMAIL, VALID_PASSWORD);
      expect(loginRes.statusCode).toStrictEqual(HTTP_STATUS.OK);

      // Fetch session
      const session = (loginRes.body as AuthSuccess).session;
      expect(session).toStrictEqual(expect.any(String));

      // Logout the session
      const logoutRes = reqAuthLogout(session);

      expect(logoutRes.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(logoutRes.body).toStrictEqual({});

      // Confirm that the session does not exist by expecting an error
      const resultDetails = reqUserDetailsUpdate(session, VALID_EMAIL2, VALID_NAME_FIRST2, VALID_NAME_LAST2);

      expect(resultDetails.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
      expect(resultDetails.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });
  });

  describe('Error cases', () => {
    test('Logging out with missing session header returns 401', () => {
      // Pass in empty session
      const res = reqAuthLogout(EMPTY_STRING);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });

    test('Logging out with invalid session returns 401', () => {
      // Pass in invalid session
      const res = reqAuthLogout(BAD_SESSION);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });
  });

  describe('Side effect cases', () => {
    test('Sessions before logout are invalid afterwards', () => {
      // Register admin user
      reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);

      // Login admin user
      const loginRes = reqAuthLogin(VALID_EMAIL, VALID_PASSWORD);

      // Fetch session
      const session = (loginRes.body as AuthSuccess).session;

      // Logout session
      reqAuthLogout(session);

      // Attempt to get details of user
      const detailsRes = reqUserDetails(session);

      expect(detailsRes.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
      expect(detailsRes.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });

    test('After logging out, user cannot create a quiz', () => {
      // Register admin user
      reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);

      // Login admin user
      const loginRes = reqAuthLogin(VALID_EMAIL, VALID_PASSWORD);

      // Fetch session
      const session = (loginRes.body as AuthSuccess).session;

      // Logout session
      reqAuthLogout(session);

      // Attempt to create a quiz
      const quizRes = reqQuizCreate(session, QUIZ_NAME, QUIZ_DESCRIPTION);

      expect(quizRes.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
      expect(quizRes.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });
  });
});
