import { adminAuthRegister } from './auth.js';
import { clear } from './other.js';

describe('adminAuthRegister', () => {

    // Reset the state of the application
    beforeEach(() => {
        clear();
    });

    // Successful registration cases
    test('Registers a valid user successfully', () => {
        const result = adminAuthRegister(
            'test@gmail.com',
            'Password123#',
            'Mahd',
            'Zahid'
        );
        expect(result).toStrictEqual({
            userId: expect.any(Number),
        });
    });

    test('Registers multiple unique users successfully', () => {
        const user1 = adminAuthRegister(
            'test1@gmail.com',
            'Password123#',
            'Mahd',
            'Zahid'
        );
        const user2 = adminAuthRegister(
            'test2@gmail.com',
            'Password123#',
            'George',
            'Jacob'
        );
        expect(user1.userId).not.toBe(user2.userId);
    });

    test('Registers user with valid name containing hyphen, apostrophe, and space', () => {
        const result = adminAuthRegister(
            'test@gmail.com',
            'Password123#',
            "O'Connor",
            'Anne-Marie Jane'
        );
        expect(result).toStrictEqual({
            userId: expect.any(Number),
        });
    });

    test('Registers user when names are exactly 2 and 20 characters long', () => {
        const maxName = 'A'.repeat(20);
        const result1 = adminAuthRegister(
            'test1@gmail.com',
            'Password123#',
            'Ai',
            'Jhenko'
        );
        const result2 = adminAuthRegister(
            'test2@gmail.com',
            'Password123#',
            maxName,
            'Jacob'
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
            'test@gmail.com',
            'Pass1234',
            'Mahd',
            'Zahid'
        );
        expect(result).toStrictEqual({
            userId: expect.any(Number),
        });
    });

    // Email Errors
    test('Returns error for invalid email format', () => {
        const result = adminAuthRegister(
            'invalidEmail',
            'Password123#',
            'Mahd',
            'Zahid'
        );
        expect(result).toStrictEqual({
            error: 'INVALID_EMAIL',
            message: expect.any(String),
        });
    });

    test('Returns error for already registered email', () => {
        adminAuthRegister('test@gmail.com', 'Password123#', 'Mahd', 'Zahid')
        const result = adminAuthRegister(
            'test@gmail.com',
            'Password123#',
            'George',
            'Jacob'
        );
        expect(result).toStrictEqual({
            error: 'INVALID_EMAIL',
            message: expect.any(String),
        });
    });

    // Password Errors
    test('Returns error when password is shorter than 8 characters', () => {
        const result = adminAuthRegister(
            'test@gmail.com',
            'Pass123',
            'Mahd',
            'Zahid'
        );
        expect(result).toStrictEqual({
            error: 'INVALID_PASSWORD',
            message: expect.any(String),
        });
    });

    test('Returns error when password has no numbers', () => {
        const result = adminAuthRegister(
            'test@gmail.com',
            'Password',
            'Mahd',
            'Zahid'
        );
        expect(result).toStrictEqual({
            error: 'INVALID_PASSWORD',
            message: expect.any(String),
        });
    });

    test('Returns error when password has no letters', () => {
        const result = adminAuthRegister(
            'test@gmail.com',
            '12345678',
            'Mahd',
            'Zahid'
        );
        expect(result).toStrictEqual({
            error: 'INVALID_PASSWORD',
            message: expect.any(String),
        });
    });

    test('Returns error when password has only special characters', () => {
        const result = adminAuthRegister(
            'test@gmail.com',
            '!@#$%^&*',
            'Mahd',
            'Zahid'
        );
        expect(result).toStrictEqual({
            error: 'INVALID_PASSWORD',
            message: expect.any(String),
        });
    });


    // First Name Errors
    test('Returns error when first name contains invalid characters', () => {
        const result = adminAuthRegister(
            'test@gmail.com',
            'Password123#',
            'Mahd123',
            'Zahid'
        );
        expect(result).toStrictEqual({
            error: 'INVALID_FIRST_NAME',
            message: expect.any(String),
        });
    });

    test('Returns error when first name is less than 2 characters', () => {
        const result = adminAuthRegister(
            'test@gmail.com',
            'Password123#',
            'M',
            'Zahid'
        );
        expect(result).toStrictEqual({
            error: 'INVALID_FIRST_NAME',
            message: expect.any(String),
        });
    });

    test('Returns error when first name is longer than 20 characters', () => {
        const longFirstName = 'M'.repeat(21)
        const result = adminAuthRegister(
            'test@gmail.com',
            'Password123#',
            longFirstName,
            'Zahid'
        );
        expect(result).toStrictEqual({
            error: 'INVALID_FIRST_NAME',
            message: expect.any(String),
        });
    });

     // Last Name Errors
    test('Returns error when last name contains invalid characters', () => {
        const result = adminAuthRegister(
            'test@gmail.com',
            'Password123#',
            'Mahd',
            'Zahid123'
        );
        expect(result).toStrictEqual({
            error: 'INVALID_LAST_NAME',
            message: expect.any(String),
        });
    });

    test('Returns error when last name is less than 2 characters', () => {
        const result = adminAuthRegister(
            'test@gmail.com',
            'Password123#',
            'Mahd',
            'Z'
        );
        expect(result).toStrictEqual({
            error: 'INVALID_LAST_NAME',
            message: expect.any(String),
        });
    });

    test('Returns error when last name is longer than 20 characters', () => {
        const longLastName = 'Z'.repeat(21)
        const result = adminAuthRegister(
            'test@gmail.com',
            'Password123#',
            'Mahd',
            longLastName
        );
        expect(result).toStrictEqual({
            error: 'INVALID_LAST_NAME',
            message: expect.any(String),
        });
    });
})