import { adminAuthRegister } from '../auth.js';
import { clear } from '../other.js';

describe('adminAuthRegister', () => {

    // Reusable test data variables

    // Emails
    const validEmail = 'test@gmail.com';
    const validEmailUser1 = 'test1@gmail.com';
    const validEmailUser2 = 'test2@gmail.com';
    const invalidEmail = 'invalidEmail';

    // Passwords
    const validPassword = 'Password123#';
    const passwordNoNumber = 'Password';
    const passwordNoLetter = '12345678';
    const passwordShort = 'Pass123';
    const passwordSpecialOnly = '!@#$%^&*';
    const password8Char = 'Pass1234';

    // Valid names
    const validFirstName = 'Mahd';
    const validLastName = 'Zahid';
    const validFirstNameUser1 = 'George'
    const validLastNameUser1 = 'Jacob'
    const validFirstNameUser2 = 'Hyder'
    const validLastNameUser2 = 'Shah'
    const firstNameWithSpecials = "O'Connor";
    const lastNameWithSpecials = 'Anne-Marie Jane';

    // Name length edge cases
    const minLengthFirstName = 'Ai';
    const minLengthLastName = 'Jo';
    const maxLengthFirstName = 'A'.repeat(20);
    const maxLengthLastName = 'B'.repeat(20);
    const shortFirstName = 'M';
    const shortLastName = 'Z';
    const longFirstName = 'M'.repeat(21);
    const longLastName = 'Z'.repeat(21);

    // Invalid names
    const invalidFirstName = 'Mahd123';
    const invalidLastName = 'Zahid123';

    // Reset the state of the application
    beforeEach(() => {
        clear();
    });

    // Successful registration cases
    test('Registers a valid user successfully', () => {
        const result = adminAuthRegister(
            validEmail,
            validPassword,
            validFirstName,
            validLastName
        );
        expect(result).toStrictEqual({
            userId: expect.any(Number),
        });
    });

    test('Registers multiple unique users successfully', () => {
        const user1 = adminAuthRegister(
            validEmailUser1,
            validPassword,
            validFirstNameUser1,
            validLastNameUser1
        );
        const user2 = adminAuthRegister(
            validEmailUser2,
            validPassword,
            validFirstNameUser2,
            validLastNameUser2
        );
        expect(user1.userId).not.toBe(user2.userId);
    });

    test('Registers user with valid name containing hyphen, apostrophe, and space', () => {
        const result = adminAuthRegister(
            validEmail,
            validPassword,
            firstNameWithSpecials,
            lastNameWithSpecials
        );
        expect(result).toStrictEqual({
            userId: expect.any(Number),
        });
    });

    test('Registers user when names are exactly 2 and 20 characters long', () => {
        const result1 = adminAuthRegister(
            validEmailUser1,
            validPassword,
            minLengthFirstName,
            minLengthLastName
        );
        const result2 = adminAuthRegister(
            validEmailUser2,
            validPassword,
            maxLengthFirstName,
            maxLengthLastName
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
            validEmail,
            password8Char,
            validFirstName,
            validLastName
        );
        expect(result).toStrictEqual({
            userId: expect.any(Number),
        });
    });

    // Email Errors
    test('Returns error for invalid email format', () => {
        const result = adminAuthRegister(
            invalidEmail,
            validPassword,
            validFirstName,
            validLastName
        );
        expect(result).toStrictEqual({
            error: 'INVALID_EMAIL',
            message: expect.any(String),
        });
    });

    test('Returns error for already registered email', () => {
        adminAuthRegister(validEmailUser1, validPassword, validFirstNameUser1, validLastNameUser1)
        const result = adminAuthRegister(
            validEmailUser1,
            validPassword,
            validFirstNameUser2,
            validLastNameUser2
        );
        expect(result).toStrictEqual({
            error: 'INVALID_EMAIL',
            message: expect.any(String),
        });
    });

    // Password Errors
    test('Returns error when password is shorter than 8 characters', () => {
        const result = adminAuthRegister(
            validEmail,
            passwordShort,
            validFirstName,
            validLastName
        );
        expect(result).toStrictEqual({
            error: 'INVALID_PASSWORD',
            message: expect.any(String),
        });
    });

    test('Returns error when password has no numbers', () => {
        const result = adminAuthRegister(
            validEmail,
            passwordNoNumber,
            validFirstName,
            validLastName
        );
        expect(result).toStrictEqual({
            error: 'INVALID_PASSWORD',
            message: expect.any(String),
        });
    });

    test('Returns error when password has no letters', () => {
        const result = adminAuthRegister(
            validEmail,
            passwordNoLetter,
            validFirstName,
            validLastName
        );
        expect(result).toStrictEqual({
            error: 'INVALID_PASSWORD',
            message: expect.any(String),
        });
    });

    test('Returns error when password has only special characters', () => {
        const result = adminAuthRegister(
            validEmail,
            passwordSpecialOnly,
            validFirstName,
            validLastName
        );
        expect(result).toStrictEqual({
            error: 'INVALID_PASSWORD',
            message: expect.any(String),
        });
    });


    // First Name Errors
    test('Returns error when first name contains invalid characters', () => {
        const result = adminAuthRegister(
            validEmail,
            validPassword,
            invalidFirstName,
            validLastName
        );
        expect(result).toStrictEqual({
            error: 'INVALID_FIRST_NAME',
            message: expect.any(String),
        });
    });

    test('Returns error when first name is less than 2 characters', () => {
        const result = adminAuthRegister(
            validEmail,
            validPassword,
            shortFirstName,
            validLastName
        );
        expect(result).toStrictEqual({
            error: 'INVALID_FIRST_NAME',
            message: expect.any(String),
        });
    });

    test('Returns error when first name is longer than 20 characters', () => {
        const result = adminAuthRegister(
            validEmail,
            validPassword,
            longFirstName,
            validLastName
        );
        expect(result).toStrictEqual({
            error: 'INVALID_FIRST_NAME',
            message: expect.any(String),
        });
    });

     // Last Name Errors
    test('Returns error when last name contains invalid characters', () => {
        const result = adminAuthRegister(
            validEmail,
            validPassword,
            validFirstName,
            invalidLastName
        );
        expect(result).toStrictEqual({
            error: 'INVALID_LAST_NAME',
            message: expect.any(String),
        });
    });

    test('Returns error when last name is less than 2 characters', () => {
        const result = adminAuthRegister(
            validEmail,
            validPassword,
            validFirstName,
            shortLastName
        );
        expect(result).toStrictEqual({
            error: 'INVALID_LAST_NAME',
            message: expect.any(String),
        });
    });

    test('Returns error when last name is longer than 20 characters', () => {
        const result = adminAuthRegister(
            validEmail,
            validPassword,
            validFirstName,
            longLastName
        );
        expect(result).toStrictEqual({
            error: 'INVALID_LAST_NAME',
            message: expect.any(String),
        });
    });
})