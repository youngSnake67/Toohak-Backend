import { adminAuthRegister } from '../auth.js';
import { clear } from '../other.js';
import { adminQuizCreate, adminQuizDescriptionUpdate, adminQuizInfo } from '../quiz.js';

// Test cases for adminQuizDescriptionUpdate
describe('adminQuizDescriptionUpdate', () => {
    let userId;
    let quizId;

    // Reset the state of the application
    beforeEach(() => {
        clear();
        // Register new user
        const user = adminAuthRegister(
            'john.doe@email.com',
            'iMaPassword1',
            'John',
            'Doe'
        );

        // User creates new quiz
        const quiz = adminQuizCreate(user.userId, 'QuizA', 'This is a quiz...');

        userId = user.userId;
        quizId = quiz.quizId;
    });

    // Success Case Tests
    describe('Success Case Tests', () => {
        // Basic case: Registered user creates quiz & updates description
        test('Successfully updates a quiz description', () => {        
            // Get the initial time
            const initialTime = adminQuizInfo(userId, quizId).timeLastEdited;

            // Update with new description
            const newDescription = 'This is a new description...';
            const result = adminQuizDescriptionUpdate(userId, quizId, newDescription);

            // Check if outcome is correct
            // Result should be empty object on success
            expect(result).toStrictEqual({});

            // Verify the new updated data
            const updatedInfo = adminQuizInfo(userId, quizId);

            expect(updatedInfo.description).toBe(newDescription);

            // Time should have updated
            expect(updatedInfo.timeLastEdited).toBeGreaterThanOrEqual(initialTime);
        });

        // Updates quiz description to an empty string
        test('Successfully updates quiz with an empty description', () => {
            // Get initial time
            const initialTime = adminQuizInfo(userId, quizId).timeLastEdited;

            // Update with new description
            const newDescription = '';
            const result = adminQuizDescriptionUpdate(userId, quizId, newDescription);

            // Check if outcome is correct
            // Result should be empty object on success
            expect(result).toStrictEqual({});

            // Verify the new updated data
            const updatedInfo = adminQuizInfo(userId, quizId);

            // Check if description was updated
            expect(updatedInfo.description).toBe(newDescription);

            // Check timeLastEdited updated
            expect(updatedInfo.timeLastEdited).toBeGreaterThanOrEqual(initialTime);
        });

        // Valid edge case: description is exactly 100 characters
        test('Successfully updates description with exactly 100 characters', () => {
            // Description is exactly 100 characters
            const validLongDescription = 'a'.repeat(100);
            const result = adminQuizDescriptionUpdate(userId, quizId, validLongDescription);
            
            // On success, 100 character description passes (returns {})
            expect(result).toStrictEqual({});
        });
    });

    

    // Error Case Tests
    describe('Error Case Tests', () => {
        // UNAUTHORISED: Updating quiz description with invalid userId
        test('Returns an UNAUTHORISED error for a non-existent userId', () => {
            // Latest userId + 1 is guaranteed to be invalid
            const invalidUserId = userId + 1;

            // Attempt to update description
            const newDescription = 'I am a description.';
            const result = adminQuizDescriptionUpdate(invalidUserId, quizId, newDescription);

            // Check if it returns UNAUTHORISED error
            expect(result).toHaveProperty('error', 'UNAUTHORISED');
        });

        // INVALID_QUIZ_ID: Updating a quiz with invalid quizId
        test('Returns an INVALID_QUIZ_ID error for a non-existent quizId', () => {
            // Latest quizId + 1 is guaranteed to be invalid
            const invalidQuizId = quizId + 1;

            // Attempt to update description
            const newDescription = 'I am a description.';
            const result = adminQuizDescriptionUpdate(userId, invalidQuizId, newDescription);

            // Check if it returns INVALID_QUIZ_ID error
            expect(result).toHaveProperty('error', 'INVALID_QUIZ_ID');
        });

        // INVALID_QUIZ_ID: User B updates User A's quiz
        test(`Returns an INVALID_QUIZ_ID error when userB updates description of userA's quiz`, () => {

            // Register a new, second user
            const userB = adminAuthRegister(
                'jane.doe@email.com',
                'iMaPassword2',
                'Jane',
                'Doe'
            );

            // User B attempts to update the description of User A's quiz
            const newDescription = 'I am a description.';
            const result = adminQuizDescriptionUpdate(userB.userId, quizId, newDescription);

            // Check if it returns INVALID_QUIZ_ID error
            expect(result).toHaveProperty('error', 'INVALID_QUIZ_ID');
        });

        // INVALID_DESCRIPTION: User updates quiz with description over 100 characters long
        test('Returns an INVALID_DESCRIPTION error when updating with description over 100 characters long', () => {
            // Description is exactly 101 characters
            const invalidLongDescription = 'a'.repeat(101);
            const result = adminQuizDescriptionUpdate(userId, quizId, invalidLongDescription);
            
            // Should return INVALID_DESCRIPTION
            expect(result).toHaveProperty('error', 'INVALID_DESCRIPTION');
        });

        // UNAUTHORISED: Updating quiz description after running clear()
        test('Returns an UNAUTHORISED error when updating description after running clear()', () => {
            // We have one user, and a quiz in the database (userId, quizId)

            // Run clear()
            clear();

            // Attempt to update previously correct ids
            const description = 'I am a description...';
            const result = adminQuizDescriptionUpdate(userId, quizId, description);

            // Should return UNAUTHORISED
            expect(result).toHaveProperty('error', 'UNAUTHORISED');
        });
    });
});