import { reqQuizCreate, reqAuthRegister, reqQuizInfo, reqQuizNameUpdate, reqClear } from './wrappers';
import { AuthSuccess, QuizIdReturn, QuizInfo } from '../interfaces';

// Reusable Test Data

// User details for creating test accounts
const VALID_EMAIL = 'funky.email@gmail.com';
const ANOTHER_VALID_EMAIL = 'cool.email@gmail.com';
const VALID_PASSWORD = 'Averyvalidpassword3';
const VALID_USER_NAME = 'Yuva';
const VALID_USER_LAST_NAME = 'Nagia';

// An arbitrary ID for error testing
const NON_EXISTENT_USER_ID = 'sdhbfskhbfkjb';

// Quiz names and descriptions for various test scenarios
const QUIZ_NAME = 'Yuva quiz';
const QUIZ_NAME2 = 'Yuva quiz2';
const QUIZ_NAME3 = 'Yuva quiz3';
const VALID_DESCRIPTION = 'a very nice description';
const NEW_NAME = 'A better name';

// An arbitrary ID for error testing
const NON_EXISTENT_QUIZ_ID = 123141323132;

// Invalid names for testing validation rules
const OVERLY_LONG_NAME = 'This quiz name is very much way too longgggg';
const TOO_SHORT_NAME = 'ha';
const INVALID_QUIZ_NAME = '#21 %31w';
const INVALID_QUIZ_NAME2 = '543@!*';

// Test suite for the reqQuizNameUpdate function
describe.skip('Tests for reqQuizNameUpdate', () => {
  // Define state variables to hold IDs created in the setup
  let newUserId: string, firstQuizId: number, secondQuizId: number, secondUserId: string;

  // This block runs before each test to set up a consistent initial state
  beforeEach(() => {
    const clear = reqClear();
    expect(clear.statusCode).toBe(200);
    // Register a primary user
    let res = reqAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    );
    expect(res.statusCode).toBe(200);
    newUserId = (res.body as AuthSuccess).session;

    // Create one quiz for the primary user
    res = reqQuizCreate(
      newUserId,
      QUIZ_NAME,
      VALID_DESCRIPTION
    );
    expect(res.statusCode).toBe(200);
    firstQuizId = (res.body as QuizIdReturn).quizId;
    // Register a secondary user for ownership tests
    res = reqAuthRegister(
      ANOTHER_VALID_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    );
    secondUserId = (res.body as AuthSuccess).session;

    // Create two quizzes for the secondary user to test for name duplication
    res = reqQuizCreate(
      secondUserId,
      QUIZ_NAME2,
      VALID_DESCRIPTION
    );
    expect(res.statusCode).toBe(200);
    secondQuizId = (res.body as QuizIdReturn).quizId;

    res = reqQuizCreate(
      secondUserId,
      QUIZ_NAME3,
      VALID_DESCRIPTION
    );
    expect(res.statusCode).toBe(200);
    // At this point:
    // newUserId has one quiz: firstQuizId ('Yuva quiz')
    // secondUserId has two quizzes: secondQuizId ('Yuva quiz2') and ('Yuva quiz3')
  });

  // Grouping for successful update scenarios
  describe('Success cases', () => {
    // Checks that the function returns an empty object on success
    test('The function returns an empty object', () => {
      const res = reqQuizNameUpdate(newUserId, firstQuizId, NEW_NAME);
      expect(res.statusCode).toBe(200);
      expect(res.body).toStrictEqual({});
    });

    // Checks that the function's name has been updated in data
    test('Updated name to "a better name"', () => {
      const BEFORE_UPDATE = Math.floor(Date.now() / 1000);
      let res = reqQuizNameUpdate(newUserId, firstQuizId, NEW_NAME);
      expect(res.statusCode).toBe(200);
      res = reqQuizInfo(newUserId, firstQuizId);
      expect(res.statusCode).toBe(200);
      // Verify the name and other details are correct
      expect(res.body).toStrictEqual({
        quizId: firstQuizId,
        name: NEW_NAME,
        timeCreated: expect.any(Number),
        timeLastEdited: expect.any(Number),
        description: VALID_DESCRIPTION
      });
      // Check that the timeLastEdited was updated
      expect((res.body as QuizInfo).timeLastEdited).toBeGreaterThanOrEqual(BEFORE_UPDATE);
    });

    // Checks that multiple updates to the same quiz works as expected
    test('Updated to new name, then updated back to old name', () => {
      // First update: change the quiz to the new name
      let res = reqQuizNameUpdate(newUserId, firstQuizId, NEW_NAME);
      expect(res.statusCode).toBe(200);
      res = reqQuizInfo(newUserId, firstQuizId);
      expect(res.statusCode).toBe(200);
      expect((res.body as QuizInfo).name).toBe(NEW_NAME);

      // Second update: change the quiz back to the original name
      reqQuizNameUpdate(newUserId, firstQuizId, QUIZ_NAME);
      expect(res.statusCode).toBe(200);
      res = reqQuizInfo(newUserId, firstQuizId);
      expect((res.body as QuizInfo).name).toBe(QUIZ_NAME);
    });

    // Checks that updating a quiz to its current name is a valid operation
    test('No error when a quiz has the same name, owner and quizId', () => {
      const res = reqQuizNameUpdate(secondUserId, secondQuizId, QUIZ_NAME2);
      expect(res.body).toStrictEqual({});
    });
  });

  // Grouping for failure scenarios
  describe('Fail cases', () => {
    // Test the case that the userId given does not exist, expecting an error
    test('userId does not exist', () => {
      const res = reqQuizNameUpdate(NON_EXISTENT_USER_ID, secondQuizId, NEW_NAME);
      expect(res.statusCode).toBe(401);
      expect((res.body)).toStrictEqual({
        error: 'UNAUTHORISED',
        message: expect.any(String)
      });
    });

    // Test the case that the name has non-alphanumeric characters other than a space
    test('Name has invalid characters', () => {
      let res = reqQuizNameUpdate(newUserId, firstQuizId, INVALID_QUIZ_NAME);
      expect(res.statusCode).toBe(400);
      expect(res.body).toStrictEqual({
        error: 'INVALID_QUIZ_NAME',
        message: expect.any(String)
      });
      res = reqQuizNameUpdate(newUserId, firstQuizId, INVALID_QUIZ_NAME2);
      expect(res.statusCode).toBe(400);
      expect(res.body).toStrictEqual({
        error: 'INVALID_QUIZ_NAME',
        message: expect.any(String)
      });
    });

    // Test the case that the quizId does not match a quiz which exists
    test('QuizId does not match an existing quiz', () => {
      const res = reqQuizNameUpdate(newUserId, NON_EXISTENT_QUIZ_ID, NEW_NAME);
      expect(res.statusCode).toBe(403);
      expect(res.body).toStrictEqual({
        error: 'INVALID_QUIZ_ID',
        message: expect.any(String)
      });
    });

    // Test the case that the quizId does not belong to a quiz which the user owns
    test('QuizId does not match the given userId', () => {
      const res = reqQuizNameUpdate(newUserId, secondQuizId, NEW_NAME);
      expect(res.statusCode).toBe(403);
      expect(res.body).toStrictEqual({
        error: 'INVALID_QUIZ_ID',
        message: expect.any(String)
      });
    });

    // Test the case that a quiz which the user owns already has the name to be updated to
    test('Returns an error because the new name already exists in the quizzes of the owner', () => {
      // Attempt to rename 'Yuva quiz2' to 'Yuva quiz3', which already exists for this user
      const res = reqQuizNameUpdate(secondUserId, secondQuizId, QUIZ_NAME3);
      expect(res.statusCode).toBe(403);
      expect(res.body).toStrictEqual({
        error: 'DUPLICATE_QUIZ_NAME',
        message: expect.any(String)
      });
    });

    // If the name is less than 3 characters it is invalid
    test('Name too short', () => {
      const res = reqQuizNameUpdate(secondUserId, secondQuizId, TOO_SHORT_NAME);
      expect(res.statusCode).toBe(400);
      expect(res.body).toStrictEqual({
        error: 'INVALID_QUIZ_NAME',
        message: expect.any(String)
      });
    });

    // If the name is more than 30 characters it is invalid
    test('Name too long', () => {
      const res = reqQuizNameUpdate(secondUserId, secondQuizId, OVERLY_LONG_NAME);
      expect(res.statusCode).toBe(400);
      expect(res.body).toStrictEqual({
        error: 'INVALID_QUIZ_NAME',
        message: expect.any(String)
      });
    });
  });
});
