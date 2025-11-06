import { reqAuthRegister, reqAuthLogin, reqAuthLogout, reqQuizCreate, reqUserDetails, reqClear, reqUserDetailsUpdate } from './wrappers';
import { AuthSuccess } from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

// Test variables
const VALID_EMAIL = 'test@example.com';
const VALID_PASSWORD = 'Password123';
const VALID_NAME_FIRST = 'John';
const VALID_NAME_LAST = 'Smith';
const QUIZ_DESCRIPTION = 'A very important quiz description';

const VALID_EMAIL2 = 'second@example.com';
const VALID_NAME_FIRST2 = 'Lionel';
const VALID_NAME_LAST2 = 'Pessi';

// Session
const BAD_SESSION = 'averybadsession';

describe('POST /v1/admin/auth/logout: reqAuthLogout', () => {
  beforeEach(() => {
    reqClear();
  });

  describe('Success cases', () => {
    test('User can log out successfully and session becomes invalid', () => {
      // register the user
      reqAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );

      // login a valid user
      const loginRes = reqAuthLogin(VALID_EMAIL, VALID_PASSWORD);
      expect(loginRes.statusCode).toBe(HTTP_STATUS.OK);

      // get session
      const session = (loginRes.body as AuthSuccess).session;

      expect(session).toEqual(expect.any(String));

      // logout the admin with active session
      const logoutRes = reqAuthLogout(session);

      // expect it to properly logout the active
      expect(logoutRes.statusCode).toBe(HTTP_STATUS.OK);
      expect(logoutRes.body).toStrictEqual({});

      // Use the session to see it is actually logged out by trying to update user details
      const resultDetails = reqUserDetailsUpdate(session, VALID_EMAIL2, VALID_NAME_FIRST2, VALID_NAME_LAST2);

      // expect it not to work and throw error as session is now removed and cant update
      expect(resultDetails.statusCode).toBe(HTTP_STATUS.UNAUTHORISED);
      expect(resultDetails.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });
  });

  describe('Error cases', () => {
    test('Logging out with missing session header returns 401', () => {
      // pass in empty session to logout
      const res = reqAuthLogout('');

      // expect error
      expect(res.statusCode).toBe(HTTP_STATUS.UNAUTHORISED);
      expect(res.body).toStrictEqual({

        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });

    test('Logging out with invalid session returns 401', () => {
      const res = reqAuthLogout(BAD_SESSION);

      expect(res.statusCode).toBe(HTTP_STATUS.UNAUTHORISED);

      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });
  });

  describe('Side effect cases', () => {
    test('Sessions before logout are invalid afterwards', () => {
      // register user
      reqAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );

      // login the valid user
      const loginRes = reqAuthLogin(VALID_EMAIL, VALID_PASSWORD);

      // get the session
      const session = (loginRes.body as AuthSuccess).session;

      // logout the admin user
      reqAuthLogout(session);

      // try get details of user
      const detailsRes = reqUserDetails(session);

      // expect error since cant check details without being logged in
      expect(detailsRes.statusCode).toBe(HTTP_STATUS.UNAUTHORISED);
      expect(detailsRes.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });

    test('After logging out, user cannot create a quiz', () => {
      // register valid user
      reqAuthRegister(VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );

      // login the valid user
      const loginRes = reqAuthLogin(VALID_EMAIL, VALID_PASSWORD);

      // get the session
      const session = (loginRes.body as AuthSuccess).session;

      // logout user based on session
      reqAuthLogout(session);

      // try to create quiz
      const quizRes = reqQuizCreate(session, `${VALID_NAME_FIRST} ${VALID_NAME_LAST}`, QUIZ_DESCRIPTION);

      // expect error since cant check details without being logged in as have no session
      expect(quizRes.statusCode).toBe(HTTP_STATUS.UNAUTHORISED);
      expect(quizRes.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });
  });
});
