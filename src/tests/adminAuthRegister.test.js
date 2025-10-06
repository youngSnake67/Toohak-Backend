import { adminAuthRegister } from '../auth.js';
import { clear } from '../other.js';

describe('adminAuthRegister', () => {

    // Reusable test data variables

    // Emails
    const VALID_EMAIL              = 'test@gmail.com';
    const VALID_EMAIL_USER1        = 'test1@gmail.com';
    const VALID_EMAIL_USER2        = 'test2@gmail.com';
    const INVALID_EMAIL            = 'invalidEmail';

    // Passwords
    const VALID_PASSWORD           = 'Password123#';
    const PASSWORD_NO_NUMBER       = 'Password';
    const PASSWORD_NO_LETTER       = '12345678';
    const PASSWORD_SHORT           = 'Pass123';
    const PASSWORD_SPECIAL_ONLY    = '!@#$%^&*';
    const PASSWORD_EIGHT_CHAR      = 'Pass1234';

    // Valid names
    const VALID_FIRST_NAME         = 'Mahd';
    const VALID_LAST_NAME          = 'Zahid';
    const VALID_FIRST_NAME_USER1   = 'George';
    const VALID_LAST_NAME_USER1    = 'Jacob';
    const VALID_FIRST_NAME_USER2   = 'Hyder';
    const VALID_LAST_NAME_USER2    = 'Shah';
    const FIRST_NAME_WITH_SPECIALS = "O'Connor";
    const LAST_NAME_WITH_SPECIALS  = 'Anne-Marie Jane';

    // Name length edge cases
    const MIN_LENGTH_FIRST_NAME    = 'Ai';
    const MIN_LENGTH_LAST_NAME     = 'Jo';
    const MAX_LENGTH_FIRST_NAME    = 'A'.repeat(20);
    const MAX_LENGTH_LAST_NAME     = 'B'.repeat(20);
    const SHORT_FIRST_NAME         = 'M';
    const SHORT_LAST_NAME          = 'Z';
    const LONG_FIRST_NAME          = 'M'.repeat(21);
    const LONG_LAST_NAME           = 'Z'.repeat(21);

    // Invalid names
    const INVALID_FIRST_NAME       = 'Mahd123';
    const INVALID_LAST_NAME        = 'Zahid123';

    // Reset the state of the application
    beforeEach(() => {
        clear();
    });

    // Successful registration cases
    test('Registers a valid user successfully', () => {
        const result = adminAuthRegister(
            VALID_EMAIL,
            VALID_PASSWORD,
            VALID_FIRST_NAME,
            VALID_LAST_NAME
        );
        expect(result).toStrictEqual({
            userId: expect.any(Number),
        });
    });

    test('Registers multiple unique users successfully', () => {
        const user1 = adminAuthRegister(
            VALID_EMAIL_USER1,
            VALID_PASSWORD,
            VALID_FIRST_NAME_USER1,
            VALID_LAST_NAME_USER1
        );
        const user2 = adminAuthRegister(
            VALID_EMAIL_USER2,
            VALID_PASSWORD,
            VALID_FIRST_NAME_USER2,
            VALID_LAST_NAME_USER2
        );
        expect(user1.userId).not.toBe(user2.userId);
    });

    test('Registers user with valid name containing hyphen, apostrophe, and space', () => {
        const result = adminAuthRegister(
            VALID_EMAIL,
            VALID_PASSWORD,
            FIRST_NAME_WITH_SPECIALS,
            LAST_NAME_WITH_SPECIALS
        );
        expect(result).toStrictEqual({
            userId: expect.any(Number),
        });
    });

    test('Registers user when names are exactly 2 and 20 characters long', () => {
        const result1 = adminAuthRegister(
            VALID_EMAIL_USER1,
            VALID_PASSWORD,
            MIN_LENGTH_FIRST_NAME,
            MIN_LENGTH_LAST_NAME
        );
        const result2 = adminAuthRegister(
            VALID_EMAIL_USER2,
            VALID_PASSWORD,
            MAX_LENGTH_FIRST_NAME,
            MAX_LENGTH_LAST_NAME
        );
        expect(result1).toStrictEqual({ 
            userId: expect.any(Number) 
        });
        expect(result2).toStrictEqual({ 
            userId: expect.any(Number) 
        });
    });

    test('Registers user with exactly 8 character password', () => {
        const result = adminAuthRegister(
            VALID_EMAIL,
            PASSWORD_EIGHT_CHAR,
            VALID_FIRST_NAME,
            VALID_LAST_NAME
        );
        expect(result).toStrictEqual({
            userId: expect.any(Number),
        });
    });

    // Email Errors
    test('Returns error for invalid email format', () => {
        const result = adminAuthRegister(
            INVALID_EMAIL,
            VALID_PASSWORD,
            VALID_FIRST_NAME,
            VALID_LAST_NAME
        );
        expect(result).toStrictEqual({
            error: 'INVALID_EMAIL',
            message: expect.any(String),
        });
    });

    test('Returns error for already registered email', () => {
        adminAuthRegister(VALID_EMAIL_USER1, VALID_PASSWORD, VALID_FIRST_NAME_USER1, VALID_LAST_NAME_USER1)
        const result = adminAuthRegister(
            VALID_EMAIL_USER1,
            VALID_PASSWORD,
            VALID_FIRST_NAME_USER2,
            VALID_LAST_NAME_USER2
        );
        expect(result).toStrictEqual({
            error: 'INVALID_EMAIL',
            message: expect.any(String),
        });
    });

    // Password Errors
    test('Returns error when password is shorter than 8 characters', () => {
        const result = adminAuthRegister(
            VALID_EMAIL,
            PASSWORD_SHORT,
            VALID_FIRST_NAME,
            VALID_LAST_NAME
        );
        expect(result).toStrictEqual({
            error: 'INVALID_PASSWORD',
            message: expect.any(String),
        });
    });

    test('Returns error when password has no numbers', () => {
        const result = adminAuthRegister(
            VALID_EMAIL,
            PASSWORD_NO_NUMBER,
            VALID_FIRST_NAME,
            VALID_LAST_NAME
        );
        expect(result).toStrictEqual({
            error: 'INVALID_PASSWORD',
            message: expect.any(String),
        });
    });

    test('Returns error when password has no letters', () => {
        const result = adminAuthRegister(
            VALID_EMAIL,
            PASSWORD_NO_LETTER,
            VALID_FIRST_NAME,
            VALID_LAST_NAME
        );
        expect(result).toStrictEqual({
            error: 'INVALID_PASSWORD',
            message: expect.any(String),
        });
    });

    test('Returns error when password has only special characters', () => {
        const result = adminAuthRegister(
            VALID_EMAIL,
            PASSWORD_SPECIAL_ONLY,
            VALID_FIRST_NAME,
            VALID_LAST_NAME
        );
        expect(result).toStrictEqual({
            error: 'INVALID_PASSWORD',
            message: expect.any(String),
        });
    });


    // First Name Errors
    test('Returns error when first name contains invalid characters', () => {
        const result = adminAuthRegister(
            VALID_EMAIL,
            VALID_PASSWORD,
            INVALID_FIRST_NAME,
            VALID_LAST_NAME
        );
        expect(result).toStrictEqual({
            error: 'INVALID_FIRST_NAME',
            message: expect.any(String),
        });
    });

    test('Returns error when first name is less than 2 characters', () => {
        const result = adminAuthRegister(
            VALID_EMAIL,
            VALID_PASSWORD,
            SHORT_FIRST_NAME,
            VALID_LAST_NAME
        );
        expect(result).toStrictEqual({
            error: 'INVALID_FIRST_NAME',
            message: expect.any(String),
        });
    });

    test('Returns error when first name is longer than 20 characters', () => {
        const result = adminAuthRegister(
            VALID_EMAIL,
            VALID_PASSWORD,
            LONG_FIRST_NAME,
            VALID_LAST_NAME
        );
        expect(result).toStrictEqual({
            error: 'INVALID_FIRST_NAME',
            message: expect.any(String),
        });
    });

     // Last Name Errors
    test('Returns error when last name contains invalid characters', () => {
        const result = adminAuthRegister(
            VALID_EMAIL,
            VALID_PASSWORD,
            VALID_FIRST_NAME,
            INVALID_LAST_NAME
        );
        expect(result).toStrictEqual({
            error: 'INVALID_LAST_NAME',
            message: expect.any(String),
        });
    });

    test('Returns error when last name is less than 2 characters', () => {
        const result = adminAuthRegister(
            VALID_EMAIL,
            VALID_PASSWORD,
            VALID_FIRST_NAME,
            SHORT_LAST_NAME
        );
        expect(result).toStrictEqual({
            error: 'INVALID_LAST_NAME',
            message: expect.any(String),
        });
    });

    test('Returns error when last name is longer than 20 characters', () => {
        const result = adminAuthRegister(
            VALID_EMAIL,
            VALID_PASSWORD,
            VALID_FIRST_NAME,
            LONG_LAST_NAME
        );
        expect(result).toStrictEqual({
            error: 'INVALID_LAST_NAME',
            message: expect.any(String),
        });
    });
})