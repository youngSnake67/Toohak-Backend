import {
  reqClear,
  reqAuthRegister,
  reqAuthLogin,
  reqUserPasswordUpdate
} from './wrappers';
import { AuthSuccess, ErrorObject, EmptyObject } from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

// Main user variables
const USER_EMAIL = 'z5476687@unsw.edu.au';
const NAME_FIRST = 'Kim';
const NAME_LAST = 'Chhoeu';
const USER_PASSWORD = 'Oldpassword1';

// Test specific variables
const NEW_USER_PASSWORD = 'Newpassword1';
const WRONG_USER_PASSWORD = 'WrongOldPass1';
const SHORT_PASSWORD = 'Short1';
const NUMBERS_ONLY = '1234567890';
const LETTERS_ONLY = 'Nonumberhere';

describe('Success Case Tests', () => {
  // Universal variable that will store user session
  let session: string;

  // Clear all data before each test
  beforeEach(() => {
    reqClear();

    // Register a user and get a session for each test
    const res = reqAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    const body = res.body as AuthSuccess;
    session = body.session;
  });

  // A valid user successfully updates their password with correct inputs
  // Function returns empty object on success
  test('User successfully updates their password', () => {
    const res = reqUserPasswordUpdate(session, USER_PASSWORD, NEW_USER_PASSWORD);

    expect(res.body as EmptyObject).toStrictEqual({});
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
  });

  // After a successful password update, verify that the user can log in with the new password.
  // adminAuthLogin returns token on success
  test('User is able to login after successfully updating their password', () => {
    reqUserPasswordUpdate(session, USER_PASSWORD, NEW_USER_PASSWORD);

    const res = reqAuthLogin(USER_EMAIL, NEW_USER_PASSWORD);
    expect(res.body as AuthSuccess).toStrictEqual({ session: expect.any(String) });
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
  });

  // After a successful password update, verify that the user can not log in with the old password.
  // adminAuthLogin returns an error INVALID_CREDENTIALS
  test('User is unable to login with their old password after successfully updating their password', () => {
    reqUserPasswordUpdate(session, USER_PASSWORD, NEW_USER_PASSWORD);

    const res = reqAuthLogin(USER_EMAIL, USER_PASSWORD);
    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INVALID_CREDENTIALS,
      message: expect.any(String)
    });
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
  });
});

describe('Error case tests', () => {
  // Universal variable that will store user session
  let session: string;

  // Clear all data before each test
  beforeEach(() => {
    reqClear();

    // Register a user and get a session for each test
    const res = reqAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    const body = res.body as AuthSuccess;
    session = body.session;
  });

  // Missing session header should return UNAUTHORISED
  test('Returns UNAUTHORISED when session header is missing', () => {
    const response = reqUserPasswordUpdate('', USER_PASSWORD, NEW_USER_PASSWORD);
    expect(response.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
    expect(response.body).toStrictEqual({
      error: ERROR_TYPES.UNAUTHORISED,
      message: expect.any(String),
    });
  });

  // Error handling, attempt to update a password for a non-existent user
  // i.e. UNAUTHORISED due to non-existent email
  test('Attempt to update the password of a non-existent email or user', () => {
    const invalidSessionId = 'invalid';
    const res = reqUserPasswordUpdate(invalidSessionId, USER_PASSWORD, NEW_USER_PASSWORD);

    expect(res.body).toStrictEqual({
      error: ERROR_TYPES.UNAUTHORISED,
      message: expect.any(String)
    });
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
  });

  // Error handling for if the user tries to update their password with the incorrect old password
  test('Fails to update passwords if the given old password is incorrect', () => {
    const res = reqUserPasswordUpdate(session, WRONG_USER_PASSWORD, NEW_USER_PASSWORD);

    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INVALID_OLD_PASSWORD,
      message: expect.any(String)
    });
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
  });

  // Error handling for if the user attempts to update the new password as the same as the old password
  test('Fails when newPassword is the same as oldPassword', () => {
    const res = reqUserPasswordUpdate(session, USER_PASSWORD, USER_PASSWORD);

    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INVALID_NEW_PASSWORD,
      message: expect.any(String)
    });
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
  });

  // Error handling for if the user attempts to update the new password to a password they've used previously
  test('Fails when newPassword has been used before (INVALID_NEW_PASSWORD)', () => {
    reqUserPasswordUpdate(session, USER_PASSWORD, NEW_USER_PASSWORD);
    const res = reqUserPasswordUpdate(session, NEW_USER_PASSWORD, USER_PASSWORD);

    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INVALID_NEW_PASSWORD,
      message: expect.any(String)
    });
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
  });

  // Error handling for if the user attempts to update to a new password that is less than 8 characters long
  test('Fails when newPassword is less than 8 characters', () => {
    const res = reqUserPasswordUpdate(session, USER_PASSWORD, SHORT_PASSWORD);

    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INVALID_NEW_PASSWORD,
      message: expect.any(String)
    });
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
  });

  // Error handling for if the user attempts to update to a new password that does not have at least one letter
  test('Fails when newPassword does not contain a letter', () => {
    const res = reqUserPasswordUpdate(session, USER_PASSWORD, NUMBERS_ONLY);

    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INVALID_NEW_PASSWORD,
      message: expect.any(String)
    });
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
  });

  // Error handling for if the user attempts to update to a new password that does not have at least one number
  test('Fails when newPassword does not contain a number', () => {
    const res = reqUserPasswordUpdate(session, USER_PASSWORD, LETTERS_ONLY);

    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INVALID_NEW_PASSWORD,
      message: expect.any(String)
    });
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
  });
});
