import { adminQuizList, adminQuizRemove, adminQuizCreate } from '../quiz';
import { ToohakError } from '../toohakError';
import { adminAuthRegister } from '../auth';
import { clear } from '../other';
import { getUserIdFromSession } from '../sessions';
import { AuthSuccess, QuizIdReturn, QuizListReturn } from '../interfaces';
import { ERROR_TYPES } from '../constants';

// Reusable Test Data

// User details for creating test accounts
const VALID_EMAIL = 'funky.email@gmail.com';
const EMPTY_EMAIL = 'cool.email@gmail.com';
const VALID_PASSWORD = 'averyvalidpassword3';
const VALID_USER_NAME = 'Yuva';
const VALID_USER_LAST_NAME = 'Nagia';

// Quiz details for creating test quizzes
const QUIZ_NAME = 'Yuva quiz';
const QUIZ_NAME2 = 'Yuva quiz2';
const VALID_DESCRIPTION = 'a very nice description';

// An arbitrary ID guaranteed not to exist for error testing
const NON_EXISTENT_USER_ID = -1;

// Test suite for the adminQuizList function
describe('Tests for adminQuizList', () => {
  // Define state variables to be used across tests
  let newUserId: number, newQuizId: number, secondQuizId: number, emptyUserId: number;

  // This block runs before each test to set up a consistent state
  beforeEach(() => {
    clear();
    // Register a primary user who will own quizzes
    const newUserSession = (adminAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    ) as AuthSuccess).session;
    newUserId = getUserIdFromSession(newUserSession) as number;

    // Create a first quiz for the primary user
    newQuizId = (adminQuizCreate(
      newUserId,
      QUIZ_NAME,
      VALID_DESCRIPTION
    ) as QuizIdReturn).quizId;
    // Create a second quiz for the primary user
    secondQuizId = (adminQuizCreate(
      newUserId,
      QUIZ_NAME2,
      VALID_DESCRIPTION
    ) as QuizIdReturn).quizId;
    // Register a second user who will have no quizzes
    const emptyUserSession = (adminAuthRegister(
      EMPTY_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    ) as AuthSuccess).session;
    emptyUserId = getUserIdFromSession(emptyUserSession) as number;

    // At this point:
    // newUserId has two quizzes: newQuizId and secondQuizId
    // emptyUserId has no quizzes
  });

  // Grouping for successful list retrieval scenarios
  describe('Success tests', () => {
    // Checks that the function returns an object with an empty list if there are no quizzes
    test('No quizzes currently', () => {
      // User 'emptyUserId' has no quizzes, so the list should be empty
      expect(adminQuizList(emptyUserId) as QuizListReturn).toStrictEqual({ quizzes: [] });
    });

    // Checks that that the quizzes are properly listed
    test('This user has 2 quizzes, so quiz list lists 2 quizzes in order', () => {
      // User 'newUserId' has two quizzes, check if both are returned correctly
      expect(adminQuizList(newUserId) as QuizListReturn).toStrictEqual(
        {
          quizzes:
            [
              {
                quizId: newQuizId,
                name: 'Yuva quiz'
              },
              {
                quizId: secondQuizId,
                name: 'Yuva quiz2'
              }

            ]
        }
      );
    });

    // Checks that the quizzes are properly listed after modification
    test('Second quiz removed', () => {
      // Remove one quiz and check if the list updates accordingly
      adminQuizRemove(newUserId, secondQuizId);
      expect(adminQuizList(newUserId)).toStrictEqual(
        {
          quizzes:
            [
              {
                quizId: newQuizId,
                name: 'Yuva quiz'
              }
            ]
        }
      );
    });

    // Checks that calling adminQuizList doesn't modify the data
    test('The objects are not modified after calling adminQuizList', () => {
      const initialList = adminQuizList(newUserId);
      // Verify the initial list is correct
      expect(initialList).toStrictEqual(
        {
          quizzes:
            [
              {
                quizId: newQuizId,
                name: 'Yuva quiz'
              },
              {
                quizId: secondQuizId,
                name: 'Yuva quiz2'
              }

            ]
        }
      );
      // Call the function again and verify the data hasn't changed
      const secondList = adminQuizList(newUserId);
      expect(secondList).toStrictEqual(initialList);
    });
  });

  // Grouping for failure scenarios
  describe('Failure tests', () => {
    // check that an error is returned if the userId cannot be found
    test('Invalid user ID', () => {
      // Use a non-existent user ID and expect an UNAUTHORISED error
      try {
        adminQuizList(NON_EXISTENT_USER_ID);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.UNAUTHORISED);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });
  });
});
