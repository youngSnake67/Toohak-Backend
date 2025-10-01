import { adminUserDetails, adminAuthRegister, adminAuthLogin } from '../auth.js';
import { clear } from '../other.js';


// Test cases for adminUserDetails function
describe('adminUserDetails', () => {
    // Test data variables
    const userOne = {
        email: 'john.doe@email.com',
        password: 'iMaPassword1',
        nameFirst: 'John',
        nameLast: 'Doe',
    };
    const userOneFullName = `${userOne.nameFirst} ${userOne.nameLast}`;

    // User Two Details
    const userTwo = {
        email: 'jane.doe@email.com',
        password: 'iMNOTaPassword1',
        nameFirst: 'Jane',
        nameLast: 'Doe',
    };
    const userTwoFullName = `${userTwo.nameFirst} ${userTwo.nameLast}`;

    // Incorrect Passwords for testing failed logins
    const incorrectPassword1 = 'iMaPassword2';
    const incorrectPassword2 = 'a';
    const genericWrongPassword = 'wrongPassword';

    // Reset the state of the application
    beforeEach(() => {
        clear();
    });


    // Success Case Tests
    describe('Success Case Tests', () => {
        // Basic retrieval with correct details
        test('Returns the correct user details immediately after registration', () => {
            // Register new user
            const registrationResult = adminAuthRegister(
                userOne.email,
                userOne.password,
                userOne.nameFirst,
                userOne.nameLast
            );

            // Pass the userId to adminUserDetails
            const details = adminUserDetails(registrationResult.userId);

            // Check that result is what we expect
            expect(details).toStrictEqual({
                user: {
                    userId: registrationResult.userId,
                    name: userOneFullName,
                    email: userOne.email,
                    numSuccessfulLogins: 1,
                    numFailedPasswordsSinceLastLogin: 0
                }
            });
        });

        // Correct numSuccessfulLogins Count
        test('Correctly increments numSuccessfulLogins after multiple logins', () => {
            // Register new user
            const registrationResult = adminAuthRegister(
                userOne.email,
                userOne.password,
                userOne.nameFirst,
                userOne.nameLast
            );
            
            // Fetch user details
            let details = adminUserDetails(registrationResult.userId);
            expect(details.user.numSuccessfulLogins).toStrictEqual(1);

            // Call adminAuthLogin() twice
            adminAuthLogin(userOne.email, userOne.password);
            adminAuthLogin(userOne.email, userOne.password);

            // Get new details after login attempts
            details = adminUserDetails(registrationResult.userId);

            // Total should be 1 (from registration) + 2 (from logins) = 3
            expect(details.user.numSuccessfulLogins).toStrictEqual(3);
        });

        // Correct numFailedPasswordsSinceLastLogin tracking & reset
        test('Tracks failed login attempts and resets the count on successful login', () => {
            // Register new user
            const registrationResult = adminAuthRegister(
                userOne.email,
                userOne.password,
                userOne.nameFirst,
                userOne.nameLast
            );

            
            // Fetch user details
            let details = adminUserDetails(registrationResult.userId);
            expect(details.user.numFailedPasswordsSinceLastLogin).toStrictEqual(0);

            // Fail to log in twice with correct email, wrong password
            adminAuthLogin(userOne.email, incorrectPassword1);
            adminAuthLogin(userOne.email, incorrectPassword2);

            // Fetch details after incorrect logins
            details = adminUserDetails(registrationResult.userId);
            expect(details.user.numFailedPasswordsSinceLastLogin).toStrictEqual(2);

            // Attempt successful login
            adminAuthLogin(userOne.email, userOne.password);

            // Fetch details after successful login
            details = adminUserDetails(registrationResult.userId);
            expect(details.user.numFailedPasswordsSinceLastLogin).toStrictEqual(0);
        });

        // Data isolation between users
        test('Maintains data isolation between different users', () => {
            // Create two new users
            const registrationResultOne = adminAuthRegister(
                userOne.email,
                userOne.password,
                userOne.nameFirst,
                userOne.nameLast
            );

            const registrationResultTwo = adminAuthRegister(
                userTwo.email,
                userTwo.password,
                userTwo.nameFirst,
                userTwo.nameLast
            );

            // Do a failed login attempt for User One
            adminAuthLogin(userOne.email, genericWrongPassword);

            const detailsOne = adminUserDetails(registrationResultOne.userId);
            const detailsTwo = adminUserDetails(registrationResultTwo.userId);

            // Check that User One's failed login count is 1
            expect(detailsOne).toStrictEqual({
                user: {
                    userId: registrationResultOne.userId,
                    name: userOneFullName,
                    email: userOne.email,
                    numSuccessfulLogins: 1,
                    numFailedPasswordsSinceLastLogin: 1
                }
            });

            // Check that User Two's stats are unaffected
            expect(detailsTwo).toStrictEqual({
                user: {
                    userId: registrationResultTwo.userId,
                    name: userTwoFullName,
                    email: userTwo.email,
                    numSuccessfulLogins: 1,
                    numFailedPasswordsSinceLastLogin: 0
                }
            });
        });
    });

    // Error Case Tests
    describe('Error Case Tests', () => {
        // UNAUTHORISED for a non-existent userId
        test('Returns an UNAUTHORISED error for a non-existent userId', () => {
            // Register new user
            const registrationResult = adminAuthRegister(
                userOne.email,
                userOne.password,
                userOne.nameFirst,
                userOne.nameLast
            );

            // Create Id that is guaranteed to be invalid
            const invalidUserId = registrationResult.userId + 1;

            // Get details for this invalid id
            const details = adminUserDetails(invalidUserId);

            // Check error type is correct
            expect(details).toHaveProperty('error', 'UNAUTHORISED');
        });

        // UNAUTHORISED error for userId used after calling clear()
        test('Returns an UNAUTHORISED error for a userId used after calling clear()', () => {
            // Register new user
            const registrationResult = adminAuthRegister(
                userOne.email,
                userOne.password,
                userOne.nameFirst,
                userOne.nameLast
            );
            
            // Invalidate all data
            clear();
            
            // Try to use id that was once valid
            const details = adminUserDetails(registrationResult.userId);

            expect(details).toHaveProperty('error', 'UNAUTHORISED');
        });
    });
});