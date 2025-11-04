import { adminAuthRegister, adminUserPasswordUpdate, adminAuthLogin } from '../auth';
import { ToohakError } from '../toohakError';
import { clear } from '../other';
import { getUserIdFromSession } from '../sessions';
import { AuthSuccess } from '../interfaces';
import { ERROR_TYPES } from '../constants';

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
  // Clear all data before each test
  beforeEach(() => {
    clear();
  });

  // A valid user successfully updates their password with correct inputs
  // Function returns empty object on success
  test('User successfully updates their password', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccess;
    const userId = getUserIdFromSession(user.session) as number;
    const update = adminUserPasswordUpdate(userId, USER_PASSWORD, NEW_USER_PASSWORD);

    expect(update).toStrictEqual({});
  });

  // After a successful password update, verify that the user can log in with the new password.
  // adminAuthLogin returns token on success
  test('User is able to login after successfully updating their password', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccess;
    const userId = getUserIdFromSession(user.session) as number;
    adminUserPasswordUpdate(userId, USER_PASSWORD, NEW_USER_PASSWORD);
    const login = adminAuthLogin(USER_EMAIL, NEW_USER_PASSWORD) as AuthSuccess;

    expect(login).toStrictEqual({ session: expect.any(String) });
  });

  // After a successful password update, verify that the user can not log in with the old password.
  // adminAuthLogin returns an error INVALID_CREDENTIALS
  test('User is unable to login with their old password after successfully updating their password', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccess;
    const userId = getUserIdFromSession(user.session) as number;
    adminUserPasswordUpdate(userId, USER_PASSWORD, NEW_USER_PASSWORD);
    try {
      adminAuthLogin(USER_EMAIL, USER_PASSWORD);
      fail('Expected error to be thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ToohakError);
      expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_CREDENTIALS);
      expect((err as ToohakError).message).toStrictEqual(expect.any(String));
    }
  });
});

describe('Error case tests', () => {
  beforeEach(() => {
    // Clear all data before each test
    clear();
  });

  // Error handling, attempt to update a password for a non-existent user
  // i.e. UNAUTHORISED due to non-existent email
  test('Attempt to update the password of a non-existent email or user', () => {
    const invalidUserId = -1;
    try {
      adminUserPasswordUpdate(invalidUserId, USER_PASSWORD, NEW_USER_PASSWORD);
      fail('Expected error to be thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ToohakError);
      expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.UNAUTHORISED);
      expect((err as ToohakError).message).toStrictEqual(expect.any(String));
    }
  });

  // Error handling for if the user tries to update their password with the incorrect old password
  test('Fails to update passwords if the given old password is incorrect', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccess;
    const userId = getUserIdFromSession(user.session) as number;
    try {
      adminUserPasswordUpdate(userId, WRONG_USER_PASSWORD, NEW_USER_PASSWORD);
      fail('Expected error to be thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ToohakError);
      expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_OLD_PASSWORD);
      expect((err as ToohakError).message).toStrictEqual(expect.any(String));
    }
  });

  // Error handling for if the user attempts to update the new password as the same as the old password
  test('Fails when newPassword is the same as oldPassword', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccess;
    const userId = getUserIdFromSession(user.session) as number;
    try {
      adminUserPasswordUpdate(userId, USER_PASSWORD, USER_PASSWORD);
      fail('Expected error to be thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ToohakError);
      expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_NEW_PASSWORD);
      expect((err as ToohakError).message).toStrictEqual(expect.any(String));
    }
  });

  // Error handling for if the user attempts to update the new password to a password they've used previously
  test('Fails when newPassword has been used before (INVALID_NEW_PASSWORD)', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccess;
    const userId = getUserIdFromSession(user.session) as number;

    adminUserPasswordUpdate(userId, USER_PASSWORD, NEW_USER_PASSWORD);
    try {
      adminUserPasswordUpdate(userId, NEW_USER_PASSWORD, USER_PASSWORD);
      fail('Expected error to be thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ToohakError);
      expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_NEW_PASSWORD);
      expect((err as ToohakError).message).toStrictEqual(expect.any(String));
    }
  });

  // Error handling for if the user attempts to update to a new password that is less than 8 characters long
  test('Fails when newPassword is less than 8 characters', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccess;
    const userId = getUserIdFromSession(user.session) as number;
    try {
      adminUserPasswordUpdate(userId, USER_PASSWORD, SHORT_PASSWORD);
      fail('Expected error to be thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ToohakError);
      expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_NEW_PASSWORD);
      expect((err as ToohakError).message).toStrictEqual(expect.any(String));
    }
  });

  // Error handling for if the user attempts to update to a new password that does not have at least one letter
  test('Fails when newPassword does not contain a letter', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccess;
    const userId = getUserIdFromSession(user.session) as number;
    try {
      adminUserPasswordUpdate(userId, USER_PASSWORD, NUMBERS_ONLY);
      fail('Expected error to be thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ToohakError);
      expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_NEW_PASSWORD);
      expect((err as ToohakError).message).toStrictEqual(expect.any(String));
    }
  });

  // Error handling for if the user attempts to update to a new password that does not have at least one number
  test('Fails when newPassword does not contain a number', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccess;
    const userId = getUserIdFromSession(user.session) as number;
    try {
      adminUserPasswordUpdate(userId, USER_PASSWORD, LETTERS_ONLY);
      fail('Expected error to be thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ToohakError);
      expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_NEW_PASSWORD);
      expect((err as ToohakError).message).toStrictEqual(expect.any(String));
    }
  });
});
