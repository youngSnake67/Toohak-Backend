import { adminUserDetails, adminAuthRegister } from './auth.js';
import { clear } from './other.js';


// Test cases for adminUserDetails function
describe('adminUserDetails', () => {

    // Reset the state of the application
    beforeEach(() => {
        clear();
    });


    // Sucess Case tests

    // Basic retrieval with correct details
    test('Returns the correct user details immediately after registration', () => {
        // Register user to create the data we need
        const registrationResult = adminUserDetails
    });

    // Correct numSuccessfulLogins Count
    test('Correctly increments numSuccessfulLogins after multiple logins', () => {

    });

    // Correct numFailedPasswordsSinceLastLogin tracking & reset
    test('Tracks failed login attempts and resets the count on successful login', () => {

    });

    // Data isolation between users
    test('Maintains data isolation between different users', () => {

    });


    // Error Case Tests

    // UNAUTHORISED for a non-existent userId
    test('Returns an UNAUTHORISED error for a non-existent userId', () => {

    });

    // UNAUTHORISED error for userId used after calling clear()
    test('Returns an UNAUTHORISED error for a userId used after calling clear()', () => {

    });


});
