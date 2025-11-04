import { adminAuthRegister } from '../auth';
import { ToohakError } from '../toohakError';
import { AuthSuccess, QuizIdReturn, QuizInfo } from '../interfaces';
import { clear } from '../other';
import { getUserIdFromSession } from '../sessions';
import { adminQuizCreate, adminQuizDescriptionUpdate, adminQuizInfo } from '../quiz';
import { ERROR_TYPES } from '../constants';

// Reusable variables for test data
// User A's details for registration and ownership tests
const USER_A = {
  email: 'john.doe@email.com',
  password: 'iMaPassword1',
  nameFirst: 'John',
  nameLast: 'Doe',
};

// User B's details for testing ownership permissions
const USER_B = {
  email: 'jane.doe@email.com',
  password: 'iMaPassword2',
  nameFirst: 'Jane',
  nameLast: 'Doe',
};

// Initial quiz data to be used in the beforeEach setup
const INITIAL_QUIZ = {
  name: 'QuizA',
  description: 'This is a quiz...'
};

// Various description strings for testing different scenarios
const NEW_VALID_DESCRIPTION = 'This is a new description...';
const EMPTY_DESCRIPTION = '';
const GENERIC_DESCRIPTION = 'I am a description.';
const VALID_LONG_DESCRIPTION = 'a'.repeat(100); // Boundary case: valid length
const INVALID_LONG_DESCRIPTION = 'a'.repeat(101); // Boundary case: invalid length

// Test cases for adminQuizDescriptionUpdate
describe('adminQuizDescriptionUpdate', () => {
  // State variables to hold the user and quiz IDs created in beforeEach
  let userId: number;
  let quizId: number;

  // Reset the state of the application before each test
  beforeEach(() => {
    clear();
    // Register a new user using the reusable variables
    const user = adminAuthRegister(
      USER_A.email,
      USER_A.password,
      USER_A.nameFirst,
      USER_A.nameLast
    ) as AuthSuccess;

    // User creates a new quiz
    const quiz = adminQuizCreate(getUserIdFromSession(user.session) as number, INITIAL_QUIZ.name, INITIAL_QUIZ.description) as QuizIdReturn;

    // Store the new IDs for use in the test cases
    userId = getUserIdFromSession(user.session) as number;
    quizId = quiz.quizId;
  });

  // Grouping for successful update scenarios
  describe('Success Case Tests', () => {
    // Basic case: Registered user creates quiz & updates description
    test('Successfully updates a quiz description', () => {
      const initialInfo = adminQuizInfo(userId, quizId) as QuizInfo;

      // Get the initial timestamp before making changes
      const initialTime = initialInfo.timeLastEdited;

      // Update with a new description
      const result = adminQuizDescriptionUpdate(userId, quizId, NEW_VALID_DESCRIPTION);

      // Result should be an empty object on success
      expect(result).toStrictEqual({});

      // Verify the new updated data
      const updatedInfo = adminQuizInfo(userId, quizId) as QuizInfo;
      expect(updatedInfo.description).toBe(NEW_VALID_DESCRIPTION);
      expect(updatedInfo.timeLastEdited).toBeGreaterThanOrEqual(initialTime);
    });

    // Updates quiz description to an empty string
    test('Successfully updates quiz with an empty description', () => {
      const initialTime = (adminQuizInfo(userId, quizId) as QuizInfo).timeLastEdited;

      // Update with an empty description
      const result = adminQuizDescriptionUpdate(userId, quizId, EMPTY_DESCRIPTION);

      // Result should be an empty object on success
      expect(result).toStrictEqual({});

      // Verify the new updated data
      const updatedInfo = adminQuizInfo(userId, quizId) as QuizInfo;
      expect(updatedInfo.description).toBe(EMPTY_DESCRIPTION);
      expect(updatedInfo.timeLastEdited).toBeGreaterThanOrEqual(initialTime);
    });

    // Valid edge case: description is exactly 100 characters
    test('Successfully updates description with exactly 100 characters', () => {
      const result = adminQuizDescriptionUpdate(userId, quizId, VALID_LONG_DESCRIPTION);

      // On success, the 100-character description should pass and return {}
      expect(result).toStrictEqual({});
    });
  });

  // Grouping for failure scenarios
  describe('Error Case Tests', () => {
    // UNAUTHORISED: Updating quiz description with invalid userId
    test('Returns an UNAUTHORISED error for a non-existent userId', () => {
      // Random non-existent userId
      const invalidUserId = -1;

      // Attempt to update description with an invalid user ID
      try {
        adminQuizDescriptionUpdate(invalidUserId, quizId, GENERIC_DESCRIPTION);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.UNAUTHORISED);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // INVALID_QUIZ_ID: Updating a quiz with invalid quizId
    test('Returns an INVALID_QUIZ_ID error for a non-existent quizId', () => {
      // Latest quizId + 1 is guaranteed to be an invalid/non-existent ID
      const invalidQuizId = quizId + 1;

      // Attempt to update description with an invalid quiz ID
      try {
        adminQuizDescriptionUpdate(userId, invalidQuizId, GENERIC_DESCRIPTION);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_QUIZ_ID);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // INVALID_QUIZ_ID: User B updates User A's quiz
    test('Returns an INVALID_QUIZ_ID error when USER_B updates description of USER_A\'s quiz', () => {
      // Register a new, second user
      const registeredUserB = adminAuthRegister(
        USER_B.email,
        USER_B.password,
        USER_B.nameFirst,
        USER_B.nameLast
      ) as AuthSuccess;

      const userBId = getUserIdFromSession(registeredUserB.session) as number;

      // User B attempts to update the description of User A's quiz
      try {
        adminQuizDescriptionUpdate(userBId, quizId, GENERIC_DESCRIPTION);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_QUIZ_ID);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // INVALID_DESCRIPTION: User updates quiz with description over 100 characters long
    test('Returns an INVALID_DESCRIPTION error when updating with description over 100 characters long', () => {
      // Attempt to update with a description that is too long
      try {
        adminQuizDescriptionUpdate(userId, quizId, INVALID_LONG_DESCRIPTION);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_DESCRIPTION);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // UNAUTHORISED: Updating quiz description after running clear()
    test('Returns an UNAUTHORISED error when updating description after running clear()', () => {
      // Run clear() to invalidate all data and sessions
      clear();

      // Attempt to update with previously correct but now invalid IDs
      try {
        adminQuizDescriptionUpdate(userId, quizId, GENERIC_DESCRIPTION);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.UNAUTHORISED);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });
  });
});
