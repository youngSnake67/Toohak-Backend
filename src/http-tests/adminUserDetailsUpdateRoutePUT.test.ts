import { 
  reqAuthRegister, 
  reqUserDetails, 
  reqUserDetailsUpdate, 
  reqClear 
} from './wrappers';
import { AuthSuccess, UserDetails } from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

// Test Variables
const VALID_EMAIL = 'test@example.com';
const VALID_PASSWORD = 'Password123';
const VALID_NAME_FIRST = 'John';
const VALID_NAME_LAST = 'Smith';

const VALID_EMAIL2 = 'imcool@example.com';
const VALID_PASSWORD2 = 'Coolboys123';
const VALID_NAME_FIRST2 = 'Bryan';
const VALID_NAME_LAST2 = 'Thaseues';

const INVALID_EMAIL_FORMAT = 'not-an-email';
const TOO_SHORT_NAME = 'A';
const TOO_LONG_NAME = 'ThisNameIsCoolButTooLongForWinningAndEatingApples';
const INVALID_FIRST_NAME = 'J@hn';
const INVALID_LAST_NAME = 'Br0wn';

const VALID_NEW_FIRST_NAME = 'Michael';
const VALID_NEW_LAST_NAME = 'Jackson';

const INVALID_SESSION = 'bobross';

beforeEach(() => {
  reqClear();
});

describe('PUT /v1/admin/user/details', () => {
  describe('Success cases', () => {
    test('Successfully updates user details', () => {
      // add user
      const res = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);

      // get user session
      const session = (res.body as AuthSuccess).session;

      // use route to update
      const updateRes = reqUserDetailsUpdate(session, VALID_EMAIL2, VALID_NAME_FIRST2, VALID_NAME_LAST2);

      // Success case 200 status code and {}
      expect(updateRes.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(updateRes.body).toStrictEqual({});

      const detailsRes = reqUserDetails(session);
      expect(detailsRes.statusCode).toStrictEqual(HTTP_STATUS.OK);
      const details = detailsRes.body as UserDetails;

      // should have chnaged details to what was passed in
      expect(details.user).toStrictEqual({
        userId: expect.any(Number),
        email: VALID_EMAIL2,
        name: `${VALID_NAME_FIRST2} ${VALID_NAME_LAST2}`,
        numSuccessfulLogins: expect.any(Number),
        numFailedPasswordsSinceLastLogin: expect.any(Number),
      });
    });

    test('Successfully updates only first name', () => {
      // register user
      const res = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);

      // fetch session
      const session = (res.body as AuthSuccess).session;

      // change first name
      const updateRes = reqUserDetailsUpdate(session, VALID_EMAIL, VALID_NEW_FIRST_NAME, VALID_NAME_LAST);

      expect(updateRes.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(updateRes.body).toStrictEqual({});

      const detailsRes = reqUserDetails(session);
      expect(detailsRes.statusCode).toStrictEqual(HTTP_STATUS.OK);

      const details = detailsRes.body as UserDetails;

      // expect only the new name to chnage
      expect(details.user).toStrictEqual({
        userId: expect.any(Number),
        email: VALID_EMAIL,
        name: `${VALID_NEW_FIRST_NAME} ${VALID_NAME_LAST}`,
        numSuccessfulLogins: expect.any(Number),
        numFailedPasswordsSinceLastLogin: expect.any(Number),
      });
    });

    test('Successfully updates only last name', () => {
      const res = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);

      const session = (res.body as AuthSuccess).session;

      // change last name
      const updateRes = reqUserDetailsUpdate(session, VALID_EMAIL, VALID_NAME_FIRST, VALID_NEW_LAST_NAME);

      expect(updateRes.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(updateRes.body).toStrictEqual({});

      const detailsRes = reqUserDetails(session);
      expect(detailsRes.statusCode).toStrictEqual(HTTP_STATUS.OK);

      const details = detailsRes.body as UserDetails;

      // expect only the new name to chnage
      expect(details.user).toStrictEqual({
        userId: expect.any(Number),
        email: VALID_EMAIL,
        name: `${VALID_NAME_FIRST} ${VALID_NEW_LAST_NAME}`,
        numSuccessfulLogins: expect.any(Number),
        numFailedPasswordsSinceLastLogin: expect.any(Number),
      });
    });
  });

  describe('Error cases', () => {
    test('Fails when session is missing or invalid', () => {
      const updateRes = reqUserDetailsUpdate(INVALID_SESSION, VALID_EMAIL2, VALID_NAME_FIRST2, VALID_NAME_LAST2);
      expect(updateRes.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);

      expect(updateRes.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });

    test('Fails when email format is invalid', () => {
      const res = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);
      const session = (res.body as AuthSuccess).session;

      const updateRes = reqUserDetailsUpdate(session, INVALID_EMAIL_FORMAT, VALID_NAME_FIRST, VALID_NAME_LAST);
      expect(updateRes.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(updateRes.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_EMAIL,
        message: expect.any(String),
      });
    });

    test('Fails when email is already used by another user', () => {
      reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);

      const res2 = reqAuthRegister(VALID_EMAIL2, VALID_PASSWORD2, VALID_NAME_FIRST2, VALID_NAME_LAST2);
      const session2 = (res2.body as AuthSuccess).session;

      const updateRes = reqUserDetailsUpdate(session2, VALID_EMAIL, VALID_NAME_FIRST2, VALID_NAME_LAST2);
      expect(updateRes.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);

      expect(updateRes.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_EMAIL,
        message: expect.any(String),
      });
    });

    test('Fails when first name is too short', () => {
      const res = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);

      const session = (res.body as AuthSuccess).session;

      const updateRes = reqUserDetailsUpdate(session, VALID_EMAIL, TOO_SHORT_NAME, VALID_NAME_LAST);

      expect(updateRes.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);

      expect(updateRes.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_FIRST_NAME,
        message: expect.any(String),
      });
    });

    test('Fails when first name is too long', () => {
      const res = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);
      const session = (res.body as AuthSuccess).session;

      const updateRes = reqUserDetailsUpdate(session, VALID_EMAIL, TOO_LONG_NAME, VALID_NAME_LAST);
      expect(updateRes.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);

      expect(updateRes.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_FIRST_NAME,
        message: expect.any(String),
      });
    });

    test('Fails when first name has invalid characters', () => {
      const res = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);
      const session = (res.body as AuthSuccess).session;

      const updateRes = reqUserDetailsUpdate(session, VALID_EMAIL, INVALID_FIRST_NAME, VALID_NAME_LAST);
      expect(updateRes.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);

      expect(updateRes.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_FIRST_NAME,
        message: expect.any(String),
      });
    });

    test('Fails when last name is too short', () => {
      const res = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);
      const session = (res.body as AuthSuccess).session;

      const updateRes = reqUserDetailsUpdate(session, VALID_EMAIL, VALID_NAME_FIRST, TOO_SHORT_NAME);

      expect(updateRes.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(updateRes.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_LAST_NAME,
        message: expect.any(String),
      });
    });

    test('Fails when last name is too long', () => {
      const res = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);
      const session = (res.body as AuthSuccess).session;

      const updateRes = reqUserDetailsUpdate(session, VALID_EMAIL, VALID_NAME_FIRST, TOO_LONG_NAME);
      expect(updateRes.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);

      expect(updateRes.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_LAST_NAME,
        message: expect.any(String),
      });
    });

    test('Fails when last name has invalid characters', () => {
      const res = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);
      const session = (res.body as AuthSuccess).session;

      const updateRes = reqUserDetailsUpdate(session, VALID_EMAIL, VALID_NAME_FIRST, INVALID_LAST_NAME);
      expect(updateRes.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);

      expect(updateRes.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_LAST_NAME,
        message: expect.any(String),
      });
    });
  });
});
