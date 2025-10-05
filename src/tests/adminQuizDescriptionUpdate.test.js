import { adminAuthRegister } from '../auth.js';
import { clear } from '../other.js';
import { adminQuizCreate, adminQuizDescriptionUpdate, adminQuizInfo } from '../quiz.js';


// Reusable variables for test data
const USER_A = {
    email: 'john.doe@email.com',
    password: 'iMaPassword1',
    nameFirst: 'John',
    nameLast: 'Doe',
};

const USER_B = {
    email: 'jane.doe@email.com',
    password: 'iMaPassword2',
    nameFirst: 'Jane',
    nameLast: 'Doe',
};

const INITIAL_QUIZ = {
    name: 'QuizA',
    description: 'This is a quiz...'
};

const NEW_VALID_DESCRIPTION = 'This is a new description...';
const EMPTY_DESCRIPTION = '';
const GENERIC_DESCRIPTION = 'I am a description.';
const VALID_LONG_DESCRIPTION = 'a'.repeat(100);
const INVALID_LONG_DESCRIPTION = 'a'.repeat(101);

// Test cases for adminQuizDescriptionUpdate
describe('adminQuizDescriptionUpdate', () => {

    // State variables for tests
    let userId;
    let quizId;
    
    // Reset the state of the application before each test
    beforeEach(() => {
        clear();
        // Register a new user using the reusable variables
        const user = adminAuthRegister(
            USER_A.email,
            USER_A.password,
            USER_A.nameFirst,
            USER_A.nameLast
        );

        // User creates a new quiz
        const quiz = adminQuizCreate(user.userId, INITIAL_QUIZ.name, INITIAL_QUIZ.description);

        userId = user.userId;
        quizId = quiz.quizId;
    });

    // Success Case Tests
    describe('Success Case Tests', () => {
        // Basic case: Registered user creates quiz & updates description
        test('Successfully updates a quiz description', () => {        
            const initialTime = adminQuizInfo(userId, quizId).timeLastEdited;

            // Update with a new description
            const result = adminQuizDescriptionUpdate(userId, quizId, NEW_VALID_DESCRIPTION);

            // Result should be an empty object on success
            expect(result).toStrictEqual({});

            // Verify the new updated data
            const updatedInfo = adminQuizInfo(userId, quizId);
            expect(updatedInfo.description).toBe(NEW_VALID_DESCRIPTION);
            expect(updatedInfo.timeLastEdited).toBeGreaterThanOrEqual(initialTime);
        });

        // Updates quiz description to an empty string
        test('Successfully updates quiz with an empty description', () => {
            const initialTime = adminQuizInfo(userId, quizId).timeLastEdited;

            // Update with an empty description
            const result = adminQuizDescriptionUpdate(userId, quizId, EMPTY_DESCRIPTION);

            // Result should be an empty object on success
            expect(result).toStrictEqual({});

            // Verify the new updated data
            const updatedInfo = adminQuizInfo(userId, quizId);
            expect(updatedInfo.description).toBe(EMPTY_DESCRIPTION);
            expect(updatedInfo.timeLastEdited).toBeGreaterThanOrEqual(initialTime);
        });

        // Valid edge case: description is exactly 100 characters
        test('Successfully updates description with exactly 100 characters', () => {
            const result = adminQuizDescriptionUpdate(userId, quizId, VALID_LONG_DESCRIPTION);
            
            // On success, the 100-character description passes (returns {})
            expect(result).toStrictEqual({});
        });
    });

    // Error Case Tests
    describe('Error Case Tests', () => {
        // UNAUTHORISED: Updating quiz description with invalid userId
        test('Returns an UNAUTHORISED error for a non-existent userId', () => {
            // Latest userId + 1 is guaranteed to be invalid
            const invalidUserId = userId + 1;

            // Attempt to update description with an invalid user ID
            const result = adminQuizDescriptionUpdate(invalidUserId, quizId, GENERIC_DESCRIPTION);

            // Check if it returns an UNAUTHORISED error
            expect(result).toHaveProperty('error', 'UNAUTHORISED');
        });

        // INVALID_QUIZ_ID: Updating a quiz with invalid quizId
        test('Returns an INVALID_QUIZ_ID error for a non-existent quizId', () => {
            // Latest quizId + 1 is guaranteed to be invalid
            const invalidQuizId = quizId + 1;

            // Attempt to update description with an invalid quiz ID
            const result = adminQuizDescriptionUpdate(userId, invalidQuizId, GENERIC_DESCRIPTION);

            // Check if it returns an INVALID_QUIZ_ID error
            expect(result).toHaveProperty('error', 'INVALID_QUIZ_ID');
        });

        // INVALID_QUIZ_ID: User B updates User A's quiz
        test(`Returns an INVALID_QUIZ_ID error when USER_B updates description of USER_A's quiz`, () => {
            // Register a new, second user
            const registeredUserB = adminAuthRegister(
                USER_B.email,
                USER_B.password,
                USER_B.nameFirst,
                USER_B.nameLast
            );

            // User B attempts to update the description of User A's quiz
            const result = adminQuizDescriptionUpdate(registeredUserB.userId, quizId, GENERIC_DESCRIPTION);

            // Check if it returns an INVALID_QUIZ_ID error
            expect(result).toHaveProperty('error', 'INVALID_QUIZ_ID');
        });

        // INVALID_DESCRIPTION: User updates quiz with description over 100 characters long
        test('Returns an INVALID_DESCRIPTION error when updating with description over 100 characters long', () => {
            // Attempt to update with a description that is too long
            const result = adminQuizDescriptionUpdate(userId, quizId, INVALID_LONG_DESCRIPTION);
            
            // Should return an INVALID_DESCRIPTION error
            expect(result).toHaveProperty('error', 'INVALID_DESCRIPTION');
        });

        // UNAUTHORISED: Updating quiz description after running clear()
        test('Returns an UNAUTHORISED error when updating description after running clear()', () => {
            // Run clear() to invalidate all data
            clear();

            // Attempt to update with previously correct IDs
            const result = adminQuizDescriptionUpdate(userId, quizId, GENERIC_DESCRIPTION);

            // Should return an UNAUTHORISED error
            expect(result).toHaveProperty('error', 'UNAUTHORISED');
        });
    });
});