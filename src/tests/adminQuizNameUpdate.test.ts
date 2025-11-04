import { adminQuizNameUpdate, adminQuizInfo, adminQuizCreate } from '../quiz';
import { ToohakError } from '../toohakError';
import { adminAuthRegister } from '../auth';
import { clear } from '../other';
import { getUserIdFromSession } from '../sessions';
import { AuthSuccess, QuizIdReturn, QuizInfo } from '../interfaces';
import { ERROR_TYPES } from '../constants';

// Reusable Test Data

// User details for creating test accounts
const VALID_EMAIL = 'funky.email@gmail.com';
const ANOTHER_VALID_EMAIL = 'cool.email@gmail.com';
const VALID_PASSWORD = 'Averyvalidpassword3';
const VALID_USER_NAME = 'Yuva';
const VALID_USER_LAST_NAME = 'Nagia';

// An arbitrary ID for error testing
const NON_EXISTENT_USER_ID = -1;

// Quiz names and descriptions for various test scenarios
const QUIZ_NAME = 'Yuva quiz';
const QUIZ_NAME2 = 'Yuva quiz2';
const QUIZ_NAME3 = 'Yuva quiz3';
const VALID_DESCRIPTION = 'a very nice description';
const NEW_NAME = 'A better name';

// An arbitrary ID for error testing
const NON_EXISTENT_QUIZ_ID = 1234431342;

// Invalid names for testing validation rules
const OVERLY_LONG_NAME = 'This quiz name is very much way too longgggg';
const TOO_SHORT_NAME = 'ha';
const INVALID_QUIZ_NAME = '#21 %31w';
const INVALID_QUIZ_NAME2 = '543@!*';

// Test suite for the adminQuizNameUpdate function
describe('Tests for adminQuizNameUpdate', () => {
  // Define state variables to hold IDs created in the setup
  let newUserId: number, newQuizId: number, secondQuizId: number, secondUserId: number;

  // This block runs before each test to set up a consistent initial state
  beforeEach(() => {
    clear();
    // Register a primary user
    const newUserSession = (adminAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    ) as AuthSuccess).session;
    newUserId = getUserIdFromSession(newUserSession) as number;

    // Create one quiz for the primary user
    newQuizId = (adminQuizCreate(
      newUserId,
      QUIZ_NAME,
      VALID_DESCRIPTION
    ) as QuizIdReturn).quizId;
    // Register a secondary user for ownership tests
    const secondUserSession = (adminAuthRegister(
      ANOTHER_VALID_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    ) as AuthSuccess).session;
    secondUserId = getUserIdFromSession(secondUserSession) as number;

    // Create two quizzes for the secondary user to test for name duplication
    secondQuizId = (adminQuizCreate(
      secondUserId,
      QUIZ_NAME2,
      VALID_DESCRIPTION
    ) as QuizIdReturn).quizId;
    adminQuizCreate(
      secondUserId,
      QUIZ_NAME3,
      VALID_DESCRIPTION
    );
  });

  // Grouping for successful update scenarios
  describe('Success cases', () => {
    // Checks that the function returns an empty object on success
    test('The function returns an empty object', () => {
      expect(adminQuizNameUpdate(newUserId, newQuizId, NEW_NAME)).toStrictEqual({});
    });

    // Checks that the function's name has been updated in data
    test('Updated name to "a better name"', () => {
      const BEFORE_UPDATE = Math.floor(Date.now() / 1000);
      adminQuizNameUpdate(newUserId, newQuizId, NEW_NAME);
      const quizInfo = adminQuizInfo(newUserId, newQuizId) as QuizInfo;
      // Verify the name and other details are correct, matching the Iteration 2 QuizInfo interface
      expect(quizInfo).toStrictEqual({
        quizId: newQuizId,
        name: NEW_NAME,
        timeCreated: expect.any(Number),
        timeLastEdited: expect.any(Number),
        description: VALID_DESCRIPTION,
        numQuestions: 0,
        questions: [],
        timeLimit: 0,
        thumbnailUrl: undefined
      });
      // Check that the timeLastEdited was updated
      expect(quizInfo.timeLastEdited).toBeGreaterThanOrEqual(BEFORE_UPDATE);
    });

    // Checks that multiple updates to the same quiz works as expected
    test('Updated to new name, then updated back to old name', () => {
      // First update: change the quiz to the new name
      adminQuizNameUpdate(newUserId, newQuizId, NEW_NAME);
      const updatedName = adminQuizInfo(newUserId, newQuizId) as QuizInfo;
      expect(updatedName.name).toBe(NEW_NAME);

      // Second update: change the quiz back to the original name
      adminQuizNameUpdate(newUserId, newQuizId, QUIZ_NAME);
      const backName = adminQuizInfo(newUserId, newQuizId) as QuizInfo;
      expect(backName.name).toBe(QUIZ_NAME);
    });

    // Checks that updating a quiz to its current name is a valid operation
    test('No error when a quiz has the same name, owner and quizId', () => {
      expect(adminQuizNameUpdate(secondUserId, secondQuizId, QUIZ_NAME2)).toStrictEqual({});
    });
  });

  // Grouping for failure scenarios
  describe('Fail cases', () => {
    // Test the case that the userId given does not exist, expecting an error
    test('userId does not exist', () => {
      try {
        adminQuizNameUpdate(NON_EXISTENT_USER_ID, secondQuizId, NEW_NAME);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.UNAUTHORISED);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // Test the case that the name has non-alphanumeric characters other than a space
    test('Name has invalid characters', () => {
      try {
        adminQuizNameUpdate(newUserId, newQuizId, INVALID_QUIZ_NAME);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_QUIZ_NAME);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
      try {
        adminQuizNameUpdate(newUserId, newQuizId, INVALID_QUIZ_NAME2);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_QUIZ_NAME);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // Test the case that the quizId does not match a quiz which exists
    test('QuizId does not match an existing quiz', () => {
      try {
        adminQuizNameUpdate(newUserId, NON_EXISTENT_QUIZ_ID, NEW_NAME);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_QUIZ_ID);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // Test the case that the quizId does not belong to a quiz which the user owns
    test('QuizId does not match the given userId', () => {
      try {
        adminQuizNameUpdate(newUserId, secondQuizId, NEW_NAME);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_QUIZ_ID);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // Test the case that a quiz which the user owns already has the name to be updated to
    test('Returns an error because the new name already exists in the quizzes of the owner', () => {
      // Attempt to rename 'Yuva quiz2' to 'Yuva quiz3', which already exists for this user
      try {
        adminQuizNameUpdate(secondUserId, secondQuizId, QUIZ_NAME3);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.DUPLICATE_QUIZ_NAME);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // If the name is less than 3 characters it is invalid
    test('Name too short', () => {
      try {
        adminQuizNameUpdate(secondUserId, secondQuizId, TOO_SHORT_NAME);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_QUIZ_NAME);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // If the name is more than 30 characters it is invalid
    test('Name too long', () => {
      try {
        adminQuizNameUpdate(secondUserId, secondQuizId, OVERLY_LONG_NAME);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_QUIZ_NAME);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });
  });
});
