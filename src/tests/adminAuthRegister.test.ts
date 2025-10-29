import { adminAuthRegister } from '../auth';
import { clear } from '../other';
import { AuthSuccess, ErrorObject } from '../interfaces';
import { ERROR_TYPES } from '../constants';

// Reusable test data variables

// Emails for valid, invalid, and unique user tests
const VALID_EMAIL = 'test@gmail.com';
const VALID_EMAIL_USER1 = 'test1@gmail.com';
const VALID_EMAIL_USER2 = 'test2@gmail.com';
const INVALID_EMAIL = 'invalidEmail';

// Passwords covering valid, invalid, and edge cases
const VALID_PASSWORD = 'Password123#';
const PASSWORD_NO_NUMBER = 'Password';
const PASSWORD_NO_LETTER = '12345678';
const PASSWORD_SHORT = 'Pass123';
const PASSWORD_SPECIAL_ONLY = '!@#$%^&*';
const PASSWORD_EIGHT_CHAR = 'Pass1234';

// Valid names for different scenarios
const VALID_FIRST_NAME = 'Mahd';
const VALID_LAST_NAME = 'Zahid';
const VALID_FIRST_NAME_USER1 = 'George';
const VALID_LAST_NAME_USER1 = 'Jacob';
const VALID_FIRST_NAME_USER2 = 'Hyder';
const VALID_LAST_NAME_USER2 = 'Shah';
const FIRST_NAME_WITH_SPECIALS = "O'Connor";
const LAST_NAME_WITH_SPECIALS = 'Anne-Marie Jane';

// Name length edge cases
const MIN_LENGTH_FIRST_NAME = 'Ai';
const MIN_LENGTH_LAST_NAME = 'Jo';
const MAX_LENGTH_FIRST_NAME = 'A'.repeat(20);
const MAX_LENGTH_LAST_NAME = 'B'.repeat(20);
const SHORT_FIRST_NAME = 'M';
const SHORT_LAST_NAME = 'Z';
const LONG_FIRST_NAME = 'M'.repeat(21);
const LONG_LAST_NAME = 'Z'.repeat(21);

// Invalid names containing non-alphabetic characters
const INVALID_FIRST_NAME = 'Mahd123';
const INVALID_LAST_NAME = 'Zahid123';

// Test suite for the adminAuthRegister function
describe('adminAuthRegister', () => {
  // Reset the state of the application before each test
  beforeEach(() => {
    clear();
  });

  // --- Success Cases ---

  // Test a standard, successful user registration
  test('Registers a valid user successfully', () => {
    const result = adminAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      VALID_FIRST_NAME,
      VALID_LAST_NAME
    ) as AuthSuccess;

    expect(result).toStrictEqual({
      session: expect.any(String),
    });
  });

  // Ensure two different users can be registered with unique IDs
  test('Registers multiple unique users successfully', () => {
    const user1 = adminAuthRegister(
      VALID_EMAIL_USER1,
      VALID_PASSWORD,
      VALID_FIRST_NAME_USER1,
      VALID_LAST_NAME_USER1
    ) as AuthSuccess;

    const user2 = adminAuthRegister(
      VALID_EMAIL_USER2,
      VALID_PASSWORD,
      VALID_FIRST_NAME_USER2,
      VALID_LAST_NAME_USER2
    ) as AuthSuccess;

    expect(user1.session).not.toBe(user2.session);
  });

  // Check if names with hyphens, apostrophes, and spaces are valid
  test('Registers user with valid name containing hyphen, apostrophe, and space', () => {
    const result = adminAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      FIRST_NAME_WITH_SPECIALS,
      LAST_NAME_WITH_SPECIALS
    ) as AuthSuccess;

    expect(result).toStrictEqual({
      session: expect.any(String),
    });
  });

  // Test the minimum and maximum valid name lengths
  test('Registers user when names are exactly 2 and 20 characters long', () => {
    // Test minimum length boundary
    const result1 = adminAuthRegister(
      VALID_EMAIL_USER1,
      VALID_PASSWORD,
      MIN_LENGTH_FIRST_NAME,
      MIN_LENGTH_LAST_NAME
    ) as AuthSuccess;

    // Test maximum length boundary
    const result2 = adminAuthRegister(
      VALID_EMAIL_USER2,
      VALID_PASSWORD,
      MAX_LENGTH_FIRST_NAME,
      MAX_LENGTH_LAST_NAME
    ) as AuthSuccess;

    expect(result1).toStrictEqual({
      session: expect.any(String)
    });
    expect(result2).toStrictEqual({
      session: expect.any(String)
    });
  });

  // Test the minimum valid password length of 8 characters
  test('Registers user with exactly 8 character password', () => {
    const result = adminAuthRegister(
      VALID_EMAIL,
      PASSWORD_EIGHT_CHAR,
      VALID_FIRST_NAME,
      VALID_LAST_NAME
    ) as AuthSuccess;

    expect(result).toStrictEqual({
      session: expect.any(String)
    });
  });

  // --- Error Cases ---

  // Email Errors
  // Test registration with a poorly formatted email string
  test('Returns error for invalid email format', () => {
    const result = adminAuthRegister(
      INVALID_EMAIL,
      VALID_PASSWORD,
      VALID_FIRST_NAME,
      VALID_LAST_NAME
    ) as ErrorObject;

    expect(result).toStrictEqual({
      error: ERROR_TYPES.INVALID_EMAIL,
      message: expect.any(String),
    });
  });

  // Ensure an email that is already in use cannot be registered again
  test('Returns error for already registered email', () => {
    // First, register the user successfully
    adminAuthRegister(
      VALID_EMAIL_USER1,
      VALID_PASSWORD,
      VALID_FIRST_NAME_USER1,
      VALID_LAST_NAME_USER1
    );

    // Then, attempt to register again with the same email
    const result = adminAuthRegister(
      VALID_EMAIL_USER1,
      VALID_PASSWORD,
      VALID_FIRST_NAME_USER2,
      VALID_LAST_NAME_USER2
    ) as ErrorObject;

    expect(result).toStrictEqual({
      error: ERROR_TYPES.INVALID_EMAIL,
      message: expect.any(String),
    });
  });

  // Password Errors
  // Test password that is below the minimum length requirement
  test('Returns error when password is shorter than 8 characters', () => {
    const result = adminAuthRegister(
      VALID_EMAIL,
      PASSWORD_SHORT,
      VALID_FIRST_NAME,
      VALID_LAST_NAME
    ) as ErrorObject;

    expect(result).toStrictEqual({
      error: ERROR_TYPES.INVALID_PASSWORD,
      message: expect.any(String),
    });
  });

  // Test password that lacks a required number
  test('Returns error when password has no numbers', () => {
    const result = adminAuthRegister(
      VALID_EMAIL,
      PASSWORD_NO_NUMBER,
      VALID_FIRST_NAME,
      VALID_LAST_NAME
    ) as ErrorObject;

    expect(result).toStrictEqual({
      error: ERROR_TYPES.INVALID_PASSWORD,
      message: expect.any(String),
    });
  });

  // Test password that lacks a required letter
  test('Returns error when password has no letters', () => {
    const result = adminAuthRegister(
      VALID_EMAIL,
      PASSWORD_NO_LETTER,
      VALID_FIRST_NAME,
      VALID_LAST_NAME
    ) as ErrorObject;

    expect(result).toStrictEqual({
      error: ERROR_TYPES.INVALID_PASSWORD,
      message: expect.any(String),
    });
  });

  // Test password that fails complexity rules (e.g., only special chars)
  test('Returns error when password has only special characters', () => {
    const result = adminAuthRegister(
      VALID_EMAIL,
      PASSWORD_SPECIAL_ONLY,
      VALID_FIRST_NAME,
      VALID_LAST_NAME
    ) as ErrorObject;

    expect(result).toStrictEqual({
      error: ERROR_TYPES.INVALID_PASSWORD,
      message: expect.any(String),
    });
  });

  // First Name Errors
  // Test first name with invalid characters like numbers
  test('Returns error when first name contains invalid characters', () => {
    const result = adminAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      INVALID_FIRST_NAME,
      VALID_LAST_NAME
    ) as ErrorObject;

    expect(result).toStrictEqual({
      error: ERROR_TYPES.INVALID_FIRST_NAME,
      message: expect.any(String),
    });
  });

  // Test first name that is shorter than the minimum length
  test('Returns error when first name is less than 2 characters', () => {
    const result = adminAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      SHORT_FIRST_NAME,
      VALID_LAST_NAME
    ) as ErrorObject;

    expect(result).toStrictEqual({
      error: ERROR_TYPES.INVALID_FIRST_NAME,
      message: expect.any(String),
    });
  });

  // Test first name that exceeds the maximum length
  test('Returns error when first name is longer than 20 characters', () => {
    const result = adminAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      LONG_FIRST_NAME,
      VALID_LAST_NAME
    ) as ErrorObject;

    expect(result).toStrictEqual({
      error: ERROR_TYPES.INVALID_FIRST_NAME,
      message: expect.any(String),
    });
  });

  // Last Name Errors
  // Test last name with invalid characters
  test('Returns error when last name contains invalid characters', () => {
    const result = adminAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      VALID_FIRST_NAME,
      INVALID_LAST_NAME
    ) as ErrorObject;

    expect(result).toStrictEqual({
      error: ERROR_TYPES.INVALID_LAST_NAME,
      message: expect.any(String),
    });
  });

  // Test last name that is shorter than the minimum length
  test('Returns error when last name is less than 2 characters', () => {
    const result = adminAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      VALID_FIRST_NAME,
      SHORT_LAST_NAME
    ) as ErrorObject;

    expect(result).toStrictEqual({
      error: ERROR_TYPES.INVALID_LAST_NAME,
      message: expect.any(String),
    });
  });

  // Test last name that exceeds the maximum length
  test('Returns error when last name is longer than 20 characters', () => {
    const result = adminAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      VALID_FIRST_NAME,
      LONG_LAST_NAME
    ) as ErrorObject;

    expect(result).toStrictEqual({
      error: ERROR_TYPES.INVALID_LAST_NAME,
      message: expect.any(String),
    });
  });
});
