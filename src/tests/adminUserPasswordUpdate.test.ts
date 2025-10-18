import { adminAuthRegister, adminUserPasswordUpdate, adminAuthLogin } from '../auth';
import { clear } from '../other';
import { AuthSuccessV1, ErrorObject } from '../interfaces';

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
<<<<<<< HEAD:src/tests/adminUserPasswordUpdate.test.js
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    const update = adminUserPasswordUpdate(user.token, USER_PASSWORD, NEW_USER_PASSWORD);
=======
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccessV1;
    const update = adminUserPasswordUpdate(user.userId, USER_PASSWORD, NEW_USER_PASSWORD);
>>>>>>> master:src/tests/adminUserPasswordUpdate.test.ts

    expect(update).toStrictEqual({});
  });

  // After a successful password update, verify that the user can log in with the new password.
  // adminAuthLogin returns token on success
  test('User is able to login after successfully updating their password', () => {
<<<<<<< HEAD:src/tests/adminUserPasswordUpdate.test.js
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    adminUserPasswordUpdate(user.token, USER_PASSWORD, NEW_USER_PASSWORD);
    const login = adminAuthLogin(USER_EMAIL, NEW_USER_PASSWORD);
=======
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccessV1;
    adminUserPasswordUpdate(user.userId, USER_PASSWORD, NEW_USER_PASSWORD);
    const login = adminAuthLogin(USER_EMAIL, NEW_USER_PASSWORD) as AuthSuccessV1;
>>>>>>> master:src/tests/adminUserPasswordUpdate.test.ts

    expect(login).toStrictEqual({ token: user.token });
  });

  // After a successful password update, verify that the user can not log in with the old password.
  // adminAuthLogin returns an error INVALID_CREDENTIALS
  test('User is unable to login with their old password after successfully updating their password', () => {
<<<<<<< HEAD:src/tests/adminUserPasswordUpdate.test.js
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    adminUserPasswordUpdate(user.token, USER_PASSWORD, NEW_USER_PASSWORD);
    const login = adminAuthLogin(USER_EMAIL, USER_PASSWORD);
=======
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccessV1;
    adminUserPasswordUpdate(user.userId, USER_PASSWORD, NEW_USER_PASSWORD);
    const login = adminAuthLogin(USER_EMAIL, USER_PASSWORD) as AuthSuccessV1;
>>>>>>> master:src/tests/adminUserPasswordUpdate.test.ts

    expect(login).toStrictEqual({
      error: 'INVALID_CREDENTIALS',
      message: expect.any(String)
    });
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
<<<<<<< HEAD:src/tests/adminUserPasswordUpdate.test.js
    const invalidToken = 'abc';
    const update = adminUserPasswordUpdate(invalidToken, USER_PASSWORD, NEW_USER_PASSWORD);
=======
    const invalidUserId = -1;
    const update = adminUserPasswordUpdate(invalidUserId, USER_PASSWORD, NEW_USER_PASSWORD) as ErrorObject;
>>>>>>> master:src/tests/adminUserPasswordUpdate.test.ts

    expect(update).toStrictEqual({
      error: 'UNAUTHORISED',
      message: expect.any(String)
    });
  });

  // Error handling for if the user tries to update their password with the incorrect old password
  test('Fails to update passwords if the given old password is incorrect', () => {
<<<<<<< HEAD:src/tests/adminUserPasswordUpdate.test.js
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    const update = adminUserPasswordUpdate(user.token, WRONG_USER_PASSWORD, NEW_USER_PASSWORD);
=======
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccessV1;
    const update = adminUserPasswordUpdate(user.userId, WRONG_USER_PASSWORD, NEW_USER_PASSWORD) as ErrorObject;
>>>>>>> master:src/tests/adminUserPasswordUpdate.test.ts

    expect(update).toStrictEqual({
      error: 'INVALID_OLD_PASSWORD',
      message: expect.any(String)
    });
  });

  // Error handling for if the user attempts to update the new password as the same as the old password
  test('Fails when newPassword is the same as oldPassword', () => {
<<<<<<< HEAD:src/tests/adminUserPasswordUpdate.test.js
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    const update = adminUserPasswordUpdate(user.token, USER_PASSWORD, USER_PASSWORD);
=======
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccessV1;
    const update = adminUserPasswordUpdate(user.userId, USER_PASSWORD, USER_PASSWORD) as ErrorObject;
>>>>>>> master:src/tests/adminUserPasswordUpdate.test.ts

    expect(update).toStrictEqual({
      error: 'INVALID_NEW_PASSWORD',
      message: expect.any(String)
    });
  });

  // Error handling for if the user attempts to update the new password to a password they've used previously
  test('Fails when newPassword has been used before (INVALID_NEW_PASSWORD)', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccessV1;

<<<<<<< HEAD:src/tests/adminUserPasswordUpdate.test.js
    adminUserPasswordUpdate(user.token, USER_PASSWORD, NEW_USER_PASSWORD);
    const update = adminUserPasswordUpdate(user.token, NEW_USER_PASSWORD, USER_PASSWORD);
=======
    adminUserPasswordUpdate(user.userId, USER_PASSWORD, NEW_USER_PASSWORD);
    const update = adminUserPasswordUpdate(user.userId, NEW_USER_PASSWORD, USER_PASSWORD) as ErrorObject;
>>>>>>> master:src/tests/adminUserPasswordUpdate.test.ts

    expect(update).toStrictEqual({
      error: 'INVALID_NEW_PASSWORD',
      message: expect.any(String)
    });
  });

  // Error handling for if the user attempts to update to a new password that is less than 8 characters long
  test('Fails when newPassword is less than 8 characters', () => {
<<<<<<< HEAD:src/tests/adminUserPasswordUpdate.test.js
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    const update = adminUserPasswordUpdate(user.token, USER_PASSWORD, SHORT_PASSWORD);
=======
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccessV1;
    const update = adminUserPasswordUpdate(user.userId, USER_PASSWORD, SHORT_PASSWORD) as ErrorObject;
>>>>>>> master:src/tests/adminUserPasswordUpdate.test.ts

    expect(update).toStrictEqual({
      error: 'INVALID_NEW_PASSWORD',
      message: expect.any(String)
    });
  });

  // Error handling for if the user attempts to update to a new password that does not have at least one letter
  test('Fails when newPassword does not contain a letter', () => {
<<<<<<< HEAD:src/tests/adminUserPasswordUpdate.test.js
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    const update = adminUserPasswordUpdate(user.token, USER_PASSWORD, NUMBERS_ONLY);
=======
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccessV1;
    const update = adminUserPasswordUpdate(user.userId, USER_PASSWORD, NUMBERS_ONLY) as ErrorObject;
>>>>>>> master:src/tests/adminUserPasswordUpdate.test.ts

    expect(update).toStrictEqual({
      error: 'INVALID_NEW_PASSWORD',
      message: expect.any(String)
    });
  });

  // Error handling for if the user attempts to update to a new password that does not have at least one number
  test('Fails when newPassword does not contain a number', () => {
<<<<<<< HEAD:src/tests/adminUserPasswordUpdate.test.js
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    const update = adminUserPasswordUpdate(user.token, USER_PASSWORD, LETTERS_ONLY);
=======
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccessV1;
    const update = adminUserPasswordUpdate(user.userId, USER_PASSWORD, LETTERS_ONLY) as ErrorObject;
>>>>>>> master:src/tests/adminUserPasswordUpdate.test.ts

    expect(update).toStrictEqual({
      error: 'INVALID_NEW_PASSWORD',
      message: expect.any(String)
    });
  });
});
