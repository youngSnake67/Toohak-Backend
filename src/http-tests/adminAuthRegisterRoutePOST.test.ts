import {
  reqAuthRegister,
  reqClear
} from './wrappers';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

// Reusable test data variables
const VALID_EMAIL = 'test@gmail.com';
const VALID_EMAIL_USER1 = 'test1@gmail.com';
const VALID_EMAIL_USER2 = 'test2@gmail.com';
const INVALID_EMAIL = 'invalidEmail';

const VALID_PASSWORD = 'Password123#';
const PASSWORD_NO_NUMBER = 'Password';
const PASSWORD_NO_LETTER = '12345678';
const PASSWORD_SHORT = 'Pass123';
const PASSWORD_SPECIAL_ONLY = '!@#$%^&*';
const PASSWORD_EIGHT_CHAR = 'Pass1234';

const VALID_FIRST_NAME = 'Mahd';
const VALID_LAST_NAME = 'Zahid';
const VALID_FIRST_NAME_USER1 = 'George';
const VALID_LAST_NAME_USER1 = 'Jacob';
const VALID_FIRST_NAME_USER2 = 'Hyder';
const VALID_LAST_NAME_USER2 = 'Shah';
const FIRST_NAME_WITH_SPECIALS = "O'Connor";
const LAST_NAME_WITH_SPECIALS = 'Anne-Marie Jane';

const MIN_LENGTH_FIRST_NAME = 'Ai';
const MIN_LENGTH_LAST_NAME = 'Jo';
const MAX_LENGTH_FIRST_NAME = 'A'.repeat(20);
const MAX_LENGTH_LAST_NAME = 'B'.repeat(20);
const SHORT_FIRST_NAME = 'M';
const SHORT_LAST_NAME = 'Z';
const LONG_FIRST_NAME = 'M'.repeat(21);
const LONG_LAST_NAME = 'Z'.repeat(21);
const INVALID_FIRST_NAME = 'Mahd123';
const INVALID_LAST_NAME = 'Zahid123';

describe('POST /v1/admin/auth/register', () => {
  beforeEach(() => {
    // Reset application before each test
    reqClear();
  });

  // Success Cases
  test('Registers a valid user successfully', () => {
    const res = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_FIRST_NAME, VALID_LAST_NAME);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
    expect(res.body).toStrictEqual({ session: expect.any(String) });
  });

  test('Registers multiple unique users successfully', () => {
    const res1 = reqAuthRegister(VALID_EMAIL_USER1, VALID_PASSWORD, VALID_FIRST_NAME_USER1, VALID_LAST_NAME_USER1);
    const res2 = reqAuthRegister(VALID_EMAIL_USER2, VALID_PASSWORD, VALID_FIRST_NAME_USER2, VALID_LAST_NAME_USER2);

    expect(res1.statusCode).toStrictEqual(HTTP_STATUS.OK);
    expect(res2.statusCode).toStrictEqual(HTTP_STATUS.OK);

    expect(res1.body).not.toStrictEqual(res2.body);
  });

  test('Registers user with valid name containing hyphen, apostrophe, and space', () => {
    const res = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, FIRST_NAME_WITH_SPECIALS, LAST_NAME_WITH_SPECIALS);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
    expect(res.body).toStrictEqual({ session: expect.any(String) });
  });

  test('Registers user when names are exactly 2 and 20 characters long', () => {
    const res1 = reqAuthRegister(VALID_EMAIL_USER1, VALID_PASSWORD, MIN_LENGTH_FIRST_NAME, MIN_LENGTH_LAST_NAME);
    const res2 = reqAuthRegister(VALID_EMAIL_USER2, VALID_PASSWORD, MAX_LENGTH_FIRST_NAME, MAX_LENGTH_LAST_NAME);

    expect(res1.statusCode).toStrictEqual(HTTP_STATUS.OK);
    expect(res2.statusCode).toStrictEqual(HTTP_STATUS.OK);
  });

  test('Registers user with exactly 8 character password', () => {
    const res = reqAuthRegister(VALID_EMAIL, PASSWORD_EIGHT_CHAR, VALID_FIRST_NAME, VALID_LAST_NAME);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
    expect(res.body).toStrictEqual({ session: expect.any(String) });
  });

  // Error Cases
  test('Returns error for invalid email format', () => {
    const res = reqAuthRegister(INVALID_EMAIL, VALID_PASSWORD, VALID_FIRST_NAME, VALID_LAST_NAME);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body).toStrictEqual({
      error: ERROR_TYPES.INVALID_EMAIL,
      message: expect.any(String),
    });
  });

  test('Returns error for already registered email', () => {
    reqAuthRegister(VALID_EMAIL_USER1, VALID_PASSWORD, VALID_FIRST_NAME_USER1, VALID_LAST_NAME_USER1);

    const res = reqAuthRegister(VALID_EMAIL_USER1, VALID_PASSWORD, VALID_FIRST_NAME_USER2, VALID_LAST_NAME_USER2);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body).toStrictEqual({
      error: ERROR_TYPES.INVALID_EMAIL,
      message: expect.any(String),
    });
  });

  test('Returns error when password is shorter than 8 characters', () => {
    const res = reqAuthRegister(VALID_EMAIL, PASSWORD_SHORT, VALID_FIRST_NAME, VALID_LAST_NAME);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body).toStrictEqual({
      error: ERROR_TYPES.INVALID_PASSWORD,
      message: expect.any(String),
    });
  });

  test('Returns error when password has no numbers', () => {
    const res = reqAuthRegister(VALID_EMAIL, PASSWORD_NO_NUMBER, VALID_FIRST_NAME, VALID_LAST_NAME);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body).toStrictEqual({
      error: ERROR_TYPES.INVALID_PASSWORD,
      message: expect.any(String),
    });
  });

  test('Returns error when password has no letters', () => {
    const res = reqAuthRegister(VALID_EMAIL, PASSWORD_NO_LETTER, VALID_FIRST_NAME, VALID_LAST_NAME);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body).toStrictEqual({
      error: ERROR_TYPES.INVALID_PASSWORD,
      message: expect.any(String),
    });
  });

  test('Returns error when password has only special characters', () => {
    const res = reqAuthRegister(VALID_EMAIL, PASSWORD_SPECIAL_ONLY, VALID_FIRST_NAME, VALID_LAST_NAME);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body).toStrictEqual({
      error: ERROR_TYPES.INVALID_PASSWORD,
      message: expect.any(String),
    });
  });

  test('Returns error when first name contains invalid characters', () => {
    const res = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, INVALID_FIRST_NAME, VALID_LAST_NAME);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body).toStrictEqual({
      error: ERROR_TYPES.INVALID_FIRST_NAME,
      message: expect.any(String),
    });
  });

  test('Returns error when first name is less than 2 characters', () => {
    const res = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, SHORT_FIRST_NAME, VALID_LAST_NAME);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body).toStrictEqual({
      error: ERROR_TYPES.INVALID_FIRST_NAME,
      message: expect.any(String),
    });
  });

  test('Returns error when first name is longer than 20 characters', () => {
    const res = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, LONG_FIRST_NAME, VALID_LAST_NAME);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body).toStrictEqual({
      error: ERROR_TYPES.INVALID_FIRST_NAME,
      message: expect.any(String),
    });
  });

  test('Returns error when last name contains invalid characters', () => {
    const res = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_FIRST_NAME, INVALID_LAST_NAME);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body).toStrictEqual({
      error: ERROR_TYPES.INVALID_LAST_NAME,
      message: expect.any(String),
    });
  });

  test('Returns error when last name is less than 2 characters', () => {
    const res = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_FIRST_NAME, SHORT_LAST_NAME);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body).toStrictEqual({
      error: ERROR_TYPES.INVALID_LAST_NAME,
      message: expect.any(String),
    });
  });

  test('Returns error when last name is longer than 20 characters', () => {
    const res = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_FIRST_NAME, LONG_LAST_NAME);
    
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body).toStrictEqual({
      error: ERROR_TYPES.INVALID_LAST_NAME,
      message: expect.any(String),
    });
  });
});
