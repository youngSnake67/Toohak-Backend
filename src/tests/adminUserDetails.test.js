import { adminUserDetails, adminAuthRegister, adminAuthLogin } from '../auth.js';
import { clear } from '../other.js';


// Test cases for adminUserDetails function
describe('adminUserDetails', () => {

    // Reset the state of the application
    beforeEach(() => {
        clear();
    });


    // Sucess Case Tests
    describe('Success Case Tests', () => {
        // Basic retrieval with correct details
        test('Returns the correct user details immediately after registration', () => {
            // Register new user
            const registrationResult = adminAuthRegister(
                'john.doe@email.com',
                'iMaPassword1',
                'John',
                'Doe'
            );

            // Pass the userId to adminUserDetails
            const details = adminUserDetails(registrationResult.userId);

            // Check that result is what we expect
            expect(details).toStrictEqual({
                user: {
                    userId: registrationResult.userId,
                    name: 'John Doe',
                    email: 'john.doe@email.com',
                    numSuccessfulLogins: 1,
                    numFailedPasswordsSinceLastLogin: 0
                }
            });
        });

        // Correct numSuccessfulLogins Count
        test('Correctly increments numSuccessfulLogins after multiple logins', () => {
            // Register new user
            const registrationResult = adminAuthRegister(
                'john.doe@email.com',
                'iMaPassword1',
                'John',
                'Doe'
            );
            
            // Fetch user details
            let details = adminUserDetails(registrationResult.userId);
            expect(details.user.numSuccessfulLogins).toStrictEqual(1);

            // Call adminAuthLogin()
            adminAuthLogin('john.doe@email.com', 'iMaPassword1');
            adminAuthLogin('john.doe@email.com', 'iMaPassword1');

            // Get new details after login attempts
            details = adminUserDetails(registrationResult.userId);

            // Total should be 1 (from registration) + 2 (from logins) = 3
            expect(details.user.numSuccessfulLogins).toStrictEqual(3);
        });

        // Correct numFailedPasswordsSinceLastLogin tracking & reset
        test('Tracks failed login attempts and resets the count on successful login', () => {
            // Register new user
            const registrationResult = adminAuthRegister(
                'john.doe@email.com',
                'iMaPassword1',
                'John',
                'Doe'
            );
            
            // Fetch user details
            let details = adminUserDetails(registrationResult.userId);
            expect(details.user.numFailedPasswordsSinceLastLogin).toStrictEqual(0);

            // Fail to log in twice with correct email, wrong password
            adminAuthLogin('john.doe@email.com', 'iMaPassword2');
            adminAuthLogin('john.doe@email.com', 'a');

            // Fetch details after incorrect logins
            details = adminUserDetails(registrationResult.userId);
            expect(details.user.numFailedPasswordsSinceLastLogin).toStrictEqual(2);

            // Attempt successful login
            adminAuthLogin('john.doe@email.com', 'iMaPassword1');

            // Fetch details after successful login
            details = adminUserDetails(registrationResult.userId);
            expect(details.user.numFailedPasswordsSinceLastLogin).toStrictEqual(0);
        });

        // Data isolation between users
        test('Maintains data isolation between different users', () => {
            // Create two new users
            const registrationResultOne = adminAuthRegister(
                'john.doe@email.com',
                'iMaPassword1',
                'John',
                'Doe'
            );

            const registrationResultTwo = adminAuthRegister(
                'jane.doe@email.com',
                'iMNOTaPassword1',
                'Jane',
                'Doe'
            );

            // Do a failed login attempt for John Doe
            adminAuthLogin('john.doe@email.com', 'wrongPassword');

            const detailsOne = adminUserDetails(registrationResultOne.userId);
            const detailsTwo = adminUserDetails(registrationResultTwo.userId);

            // Check that result is what we expect
            expect(detailsOne).toStrictEqual({
                user: {
                    userId: registrationResultOne.userId,
                    name: 'John Doe',
                    email: 'john.doe@email.com',
                    numSuccessfulLogins: 1,
                    numFailedPasswordsSinceLastLogin: 1
                }
            });

            expect(detailsTwo).toStrictEqual({
                user: {
                    userId: registrationResultTwo.userId,
                    name: 'Jane Doe',
                    email: 'jane.doe@email.com',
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
                'john.doe@email.com',
                'iMaPassword1',
                'John',
                'Doe'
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
                'john.doe@email.com',
                'iMaPassword1',
                'John',
                'Doe'
            );
            
            // Invalidate all data
            clear();
            
            // Try to use id that was once valid
            const details = adminUserDetails(registrationResult.userId);

            expect(details).toHaveProperty('error', 'UNAUTHORISED');
        });
    });
});