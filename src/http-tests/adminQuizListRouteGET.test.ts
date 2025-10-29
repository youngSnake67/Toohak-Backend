import { reqQuizCreate, reqAuthRegister, reqQuizRemove, reqQuizList, reqClear } from './wrappers';
import { AuthSuccess, QuizIdReturn } from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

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
const NON_EXISTENT_USER_ID = 'ajhsbdkashdkasdfsndjf';

// Test suite for the reqQuizList function
describe('Tests for reqQuizList', () => {
  // Define state variables to be used across tests
  let firstUserSession: string, firstQuiz1: number, firstQuiz2: number, emptyUserId: string;

  // This block runs before each test to set up a consistent state
  beforeEach(() => {
    const clear = reqClear();
    expect(clear.statusCode).toBe(HTTP_STATUS.OK);

    // Register a primary user who will own quizzes
    let res = reqAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    );
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    firstUserSession = (res.body as AuthSuccess).session;

    // Create a first quiz for the primary user
    res = reqQuizCreate(
      firstUserSession,
      QUIZ_NAME,
      VALID_DESCRIPTION
    );
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    firstQuiz1 = (res.body as QuizIdReturn).quizId;

    // Create a second quiz for the primary user
    res = reqQuizCreate(
      firstUserSession,
      QUIZ_NAME2,
      VALID_DESCRIPTION
    );
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    firstQuiz2 = (res.body as QuizIdReturn).quizId;
    // Register a second user who will have no quizzes
    res = reqAuthRegister(
      EMPTY_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    );
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    emptyUserId = (res.body as AuthSuccess).session;

    // At this point:
    // firstUserSession has two quizzes: firstQuiz1 and firstQuiz2
    // emptyUserId has no quizzes
  });

  // Grouping for successful list retrieval scenarios
  describe('Success tests', () => {
    // Checks that the function returns an object with an empty list if there are no quizzes
    test('No quizzes currently', () => {
      // User 'emptyUserId' has no quizzes, so the list should be empty
      const res = reqQuizList(emptyUserId);
      expect(res.statusCode).toBe(HTTP_STATUS.OK);
      expect(res.body).toStrictEqual({ quizzes: [] });
    });

    // Checks that that the quizzes are properly listed
    test('This user has 2 quizzes, so quiz list lists 2 quizzes in order', () => {
      // User 'firstUserSession' has two quizzes, check if both are returned correctly
      const res = reqQuizList(firstUserSession);
      expect(res.statusCode).toBe(HTTP_STATUS.OK);
      expect(res.body).toStrictEqual(
        {
          quizzes:
            [
              {
                quizId: firstQuiz1,
                name: 'Yuva quiz'
              },
              {
                quizId: firstQuiz2,
                name: 'Yuva quiz2'
              }

            ]
        }
      );
    });

    // Checks that the quizzes are properly listed after modification
    test('Second quiz removed', () => {
      // Remove one quiz and check if the list updates accordingly
      reqQuizRemove(firstUserSession, firstQuiz2);
      const res = reqQuizList(firstUserSession);
      expect(res.statusCode).toBe(HTTP_STATUS.OK);
      expect(res.body).toStrictEqual(
        {
          quizzes:
            [
              {
                quizId: firstQuiz1,
                name: 'Yuva quiz'
              }
            ]
        }
      );
    });

    // Checks that calling reqQuizList doesn't modify the data
    test('The objects are not modified after calling reqQuizList', () => {
      const initialList = reqQuizList(firstUserSession);
      expect(initialList.statusCode).toBe(HTTP_STATUS.OK);
      // Verify the initial list is correct
      expect(initialList.body).toStrictEqual(
        {
          quizzes:
            [
              {
                quizId: firstQuiz1,
                name: 'Yuva quiz'
              },
              {
                quizId: firstQuiz2,
                name: 'Yuva quiz2'
              }

            ]
        }
      );
      // Call the function again and verify the data hasn't changed
      const secondList = reqQuizList(firstUserSession);
      expect(initialList.statusCode).toBe(HTTP_STATUS.OK);
      expect(secondList).toStrictEqual(initialList);
    });
  });

  // Grouping for failure scenarios
  describe('Failure tests', () => {
    // check that an error is returned if the userId cannot be found
    test('Invalid user ID', () => {
      // Use a non-existent user ID and expect an UNAUTHORISED error
      const res = reqQuizList(NON_EXISTENT_USER_ID);
      expect(res.statusCode).toBe(HTTP_STATUS.UNAUTHORISED);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String)
      });
    });
  });
});
