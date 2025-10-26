import { adminAuthRegister, adminAuthLogin, adminAuthLogout } from '../auth';
import { AuthSuccess, ErrorObject } from '../interfaces';
import { clear } from '../other';
import { adminQuizCreate } from '../quiz';
import { getUserIdFromSession } from '../sessions';

// Define valid user details for registration and successful login tests
const VALID_EMAIL = 'test@example.com';
const VALID_PASSWORD = 'Password123';
const VALID_NAME_FIRST = 'Cristiano';
const VALID_NAME_LAST = 'Ronaldo';

// Define another set of credentials to use for error case testing
const RANDOM_EMAIL = 'imadiff@example.com';
const RANDOM_PASSWORD = 'diffyPassword123';

//quiz description
const QUIZ_DESCRIPTION = "A very cool and nice quiz"
//sessions
const RANDOM_SESSION = "randomsessionobvnotanumberinastring"

// Test suite for the adminAuthLogin function
describe('This tests the adminAuthLogin function', () => {

    // Before each test, clear existing data and register a new user
    beforeEach(() => {
        // Clear any existing data to ensure a clean slate for each test
        clear();

        // Register a new user so we have a valid account to test login against
        adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST) as AuthSuccess;
    });

    // Grouping tests for successful login scenarios
    describe('Success cases', () => {
        // Test case: A user provides correct credentials
        test("Successfully Logout a valid user who has been logged in", () => {

            //login using valid email and password registered with
            const result: AuthSuccess | ErrorObject = adminAuthLogin(VALID_EMAIL, VALID_PASSWORD);

            // Expect the login to be successful and return a session
            expect(result).toStrictEqual({ session: expect.any(String) });

        
            //since we know valid we extract session as AuthSuccess
            const session = (result as AuthSuccess ).session;

            //logout using the session
            const logoutResult = adminAuthLogout(session);

            expect(logoutResult).toStrictEqual({});
        });




    });

    // Grouping tests for login failure scenarios.
    describe('Error cases', () => {
        // Test case: The provided email is not registered
        test('Delete a random session not related to any logged in user', () => {

            const result: AuthSuccess | ErrorObject = adminAuthLogin(VALID_EMAIL, VALID_PASSWORD);

            //delete random session 
            let logoutResult = adminAuthLogout(RANDOM_SESSION);

            // Expect an error indicating unauthorised deletion
            expect(logoutResult).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });

        });


        // test('After logging out Valid user try to make a quiz ', () => {

        //     //login using valid email and password registered with
        //     const result: AuthSuccess | ErrorObject = adminAuthLogin(VALID_EMAIL, VALID_PASSWORD);

        //     // Expect the login to be successful and return a session
        //     expect(result).toStrictEqual({ session: expect.any(String) });


        //     //since we know valid we extract session as AuthSuccess
        //     const session = (result as AuthSuccess ).session;
        //     const userId = (getUserIdFromSession(session) as number)  ;

        //     //logout using the session
        //     const logoutResult = adminAuthLogout(session);
        //     expect(logoutResult).toStrictEqual({});


        //     //try to make a quiz
        //     let quizCreateResult = adminQuizCreate(userId, `${VALID_NAME_FIRST} ${VALID_NAME_LAST}`, QUIZ_DESCRIPTION );
            
        //     //since we are logged out 
        //     expect(quizCreateResult).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });


        // });

    });
});
