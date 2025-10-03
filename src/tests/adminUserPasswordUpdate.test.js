import { adminAuthRegister, adminUserPasswordUpdate, adminAuthLogin } from '../auth.js';
import { clear } from '../other.js';

const userEmail = 'z5476687@unsw.edu.au';
const nameFirst = 'Kim';
const nameLast = 'Chhoeu';
const userPassword = 'Oldpassword1';

describe('Success Case Tests', () => {
    beforeEach(() => {
        clear();
    });

    // A valid user successfully updates their password with correct inputs
    // Function returns empty object on success
    test('User successfully updates their password', () => {
        const user = adminAuthRegister(userEmail, userPassword, nameFirst, nameLast);
        const update = adminUserPasswordUpdate(user.userId, userPassword, 'Newpassword1');

        expect(update).toStrictEqual({});
    });

    // After a successful password update, verify that the user can log in with the new password.
    // adminAuthLogin returns userId on success
    test('User is able to login after successfully updating their password', () => {
        const user = adminAuthRegister(userEmail, userPassword, nameFirst, nameLast);
        const update = adminUserPasswordUpdate(user.userId, userPassword, 'Newpassword1');
        const login = adminAuthLogin(userEmail, 'Newpassword1');

        expect(login).toStrictEqual({ userId: user.userId });
    });

    // After a successful password update, verify that the user can not log in with the old password.
    // adminAuthLogin returns an error INVALID_CREDENTIALS
    test('User is unable to login with their old password after successfully updating their password', () => {
        const user = adminAuthRegister(userEmail, userPassword, nameFirst, nameLast);
        const update = adminUserPasswordUpdate(user.userId, userPassword, 'Newpassword1');
        const login = adminAuthLogin(userEmail, userPassword);

        expect(login).toHaveProperty('error');
    });
});

describe('Error case tests', () => {
    beforeEach(() => {
        clear();
    });

    // Error handling, attempt to update a password for a non-existent user
    // i.e. UNAUTHORISED due to non-existent email
    test('Attempt to update the password of a non-existent email or user', () => {
        const invalidUserId = -1;
        const update = adminUserPasswordUpdate(invalidUserId, userPassword, 'Newpassword1');

        expect(update).toStrictEqual({
            error: 'UNAUTHORISED',
            message: expect.any(String)
        });
    });

    // Error handling for if the user tries to update their password with the incorrect old password
    test('Fails to update passwords if the given old password is incorrect', () => {
        const user = adminAuthRegister(userEmail, userPassword, nameFirst, nameLast);
        const update = adminUserPasswordUpdate(user.userId, 'WrongOldPass1', 'Newpassword1');

        expect(update).toStrictEqual({
            error: 'INVALID_OLD_PASSWORD',
            message: expect.any(String)
        });
    });

    // Error handling for if the user attempts to update the new password as the same as the old password
    test('Fails when newPassword is the same as oldPassword', () => {
        const user = adminAuthRegister(userEmail, userPassword, nameFirst, nameLast);
        const update = adminUserPasswordUpdate(user.userId, userPassword, userPassword);

        expect(update).toStrictEqual({
            error: 'INVALID_NEW_PASSWORD',
            message: expect.any(String)
        });
    });

    // Error handling for if the user attempts to update the new password to a password they've used previously
    test('Fails when newPassword has been used before (INVALID_NEW_PASSWORD)', () => {
        const user = adminAuthRegister(userEmail, userPassword, nameFirst, nameLast);

        adminUserPasswordUpdate(user.userId, userPassword, 'Newpassword1');
        const update = adminUserPasswordUpdate(user.userId, 'Newpassword1', userPassword);

        expect(update).toStrictEqual({
            error: 'INVALID_NEW_PASSWORD',
            message: expect.any(String)
        });
    });

    // Error handling for if the user attempts to update to a new password that is less than 8 characters long
    test('Fails when newPassword is less than 8 characters', () => {
        const user = adminAuthRegister(userEmail, userPassword, nameFirst, nameLast);
        const update = adminUserPasswordUpdate(user.userId, userPassword, 'Short1');

        expect(update).toStrictEqual({
            error: 'INVALID_NEW_PASSWORD',
            message: expect.any(String)
        });
    });

    // Error handling for if the user attempts to update to a new password that does not have at least one letter
    test('Fails when newPassword does not contain a letter', () => {
        const user = adminAuthRegister(userEmail, userPassword, nameFirst, nameLast);
        const update = adminUserPasswordUpdate(user.userId, userPassword, '1234567890');

        expect(update).toStrictEqual({
            error: 'INVALID_NEW_PASSWORD',
            message: expect.any(String)
        });
    });

    // Error handling for if the user attempts to update to a new password that does not have at least one number
    test('Fails when newPassword does not contain a number', () => {
        const user = adminAuthRegister(userEmail, userPassword, nameFirst, nameLast);
        const update = adminUserPasswordUpdate(user.userId, userPassword, 'Nonumberhere');

        expect(update).toStrictEqual({
            error: 'INVALID_NEW_PASSWORD',
            message: expect.any(String)
        });
    });
});