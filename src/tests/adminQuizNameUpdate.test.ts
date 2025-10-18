import { adminQuizNameUpdate, adminQuizInfo, adminQuizCreate } from '../quiz';
import { adminAuthRegister } from '../auth';
import { clear } from '../other';
import { AuthSuccess, QuizIdReturn, QuizInfo, ErrorObject } from '../interfaces';

// Reusable Test Data

// User details for creating test accounts
const VALID_EMAIL = 'funky.email@gmail.com';
const ANOTHER_VALID_EMAIL = 'cool.email@gmail.com';
const VALID_PASSWORD = 'Averyvalidpassword3';
const VALID_USER_NAME = 'Yuva';
const VALID_USER_LAST_NAME = 'Nagia';

// An arbitrary ID for error testing
const NON_EXISTENT_USER_TOKEN = 'abc';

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
  let newUserToken: string, newQuizId: number, secondQuizId: number, secondUserToken: string;

  // This block runs before each test to set up a consistent initial state
  beforeEach(() => {
    clear();
    // Register a primary user
    newUserToken = (adminAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    ) as AuthSuccess).token;
    // Create one quiz for the primary user
    newQuizId = (adminQuizCreate(
      newUserToken,
      QUIZ_NAME,
      VALID_DESCRIPTION
    ) as QuizIdReturn).quizId;
    // Register a secondary user for ownership tests
    secondUserToken = (adminAuthRegister(
      ANOTHER_VALID_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    ) as AuthSuccess).token;
    // Create two quizzes for the secondary user to test for name duplication
    secondQuizId = (adminQuizCreate(
      secondUserToken,
      QUIZ_NAME2,
      VALID_DESCRIPTION
    ) as QuizIdReturn).quizId;
    adminQuizCreate(
      secondUserToken,
      QUIZ_NAME3,
      VALID_DESCRIPTION
    );

    // At this point:
    // newUserToken has one quiz: newQuizId ('Yuva quiz')
    // secondUserToken has two quizzes: secondQuizId ('Yuva quiz2') and ('Yuva quiz3')
  });

  // Grouping for successful update scenarios
  describe('Success cases', () => {
    // Checks that the function returns an empty object on success
    test('The function returns an empty object', () => {
      expect(adminQuizNameUpdate(newUserToken, newQuizId, NEW_NAME)).toStrictEqual({});
    });

    // Checks that the function's name has been updated in data
    test('Updated name to "a better name"', () => {
      const BEFORE_UPDATE = Math.floor(Date.now() / 1000);
      adminQuizNameUpdate(newUserToken, newQuizId, NEW_NAME);
      const quizInfo = adminQuizInfo(newUserToken, newQuizId) as QuizInfo;
      // Verify the name and other details are correct
      expect(quizInfo).toStrictEqual({
        quizId: newQuizId,
        name: NEW_NAME,
        timeCreated: expect.any(Number),
        timeLastEdited: expect.any(Number),
        description: VALID_DESCRIPTION
      });
      // Check that the timeLastEdited was updated
      expect(quizInfo.timeLastEdited).toBeGreaterThanOrEqual(BEFORE_UPDATE);
    });

    // Checks that multiple updates to the same quiz works as expected
    test('Updated to new name, then updated back to old name', () => {
      // First update: change the quiz to the new name
      adminQuizNameUpdate(newUserToken, newQuizId, NEW_NAME);
      const updatedName = adminQuizInfo(newUserToken, newQuizId) as QuizInfo;
      expect(updatedName.name).toBe(NEW_NAME);

      // Second update: change the quiz back to the original name
      adminQuizNameUpdate(newUserToken, newQuizId, QUIZ_NAME);
      const backName = adminQuizInfo(newUserToken, newQuizId) as QuizInfo;
      expect(backName.name).toBe(QUIZ_NAME);
    });

    // Checks that updating a quiz to its current name is a valid operation
    test('No error when a quiz has the same name, owner and quizId', () => {
      expect(adminQuizNameUpdate(secondUserToken, secondQuizId, QUIZ_NAME2)).toStrictEqual({});
    });
  });

  // Grouping for failure scenarios
  describe('Fail cases', () => {
    // Test the case that the token given does not exist, expecting an error
    test('token does not exist', () => {
      expect(adminQuizNameUpdate(NON_EXISTENT_USER_TOKEN, secondQuizId, NEW_NAME) as ErrorObject).toStrictEqual({
        error: 'UNAUTHORISED',
        message: expect.any(String)
      });
    });

    // Test the case that the name has non-alphanumeric characters other than a space
    test('Name has invalid characters', () => {
      expect(adminQuizNameUpdate(newUserToken, newQuizId, INVALID_QUIZ_NAME) as ErrorObject).toStrictEqual({
        error: 'INVALID_QUIZ_NAME',
        message: expect.any(String)
      });
      expect(adminQuizNameUpdate(newUserToken, newQuizId, INVALID_QUIZ_NAME2) as ErrorObject).toStrictEqual({
        error: 'INVALID_QUIZ_NAME',
        message: expect.any(String)
      });
    });

    // Test the case that the quizId does not match a quiz which exists
    test('QuizId does not match an existing quiz', () => {
      expect(adminQuizNameUpdate(newUserToken, NON_EXISTENT_QUIZ_ID, NEW_NAME) as ErrorObject).toStrictEqual({
        error: 'INVALID_QUIZ_ID',
        message: expect.any(String)
      });
    });

    // Test the case that the quizId does not belong to a quiz which the user owns
    test('QuizId does not match the given token', () => {
      expect(adminQuizNameUpdate(newUserToken, secondQuizId, NEW_NAME) as ErrorObject).toStrictEqual({
        error: 'INVALID_QUIZ_ID',
        message: expect.any(String)
      });
    });

    // Test the case that a quiz which the user owns already has the name to be updated to
    test('Returns an error because the new name already exists in the quizzes of the owner', () => {
      // Attempt to rename 'Yuva quiz2' to 'Yuva quiz3', which already exists for this user
      expect(adminQuizNameUpdate(secondUserToken, secondQuizId, QUIZ_NAME3) as ErrorObject).toStrictEqual({
        error: 'DUPLICATE_QUIZ_NAME',
        message: expect.any(String)
      });
    });

    // If the name is less than 3 characters it is invalid
    test('Name too short', () => {
      expect(adminQuizNameUpdate(secondUserToken, secondQuizId, TOO_SHORT_NAME) as ErrorObject).toStrictEqual({
        error: 'INVALID_QUIZ_NAME',
        message: expect.any(String)
      });
    });

    // If the name is more than 30 characters it is invalid
    test('Name too long', () => {
      expect(adminQuizNameUpdate(secondUserToken, secondQuizId, OVERLY_LONG_NAME) as ErrorObject).toStrictEqual({
        error: 'INVALID_QUIZ_NAME',
        message: expect.any(String)
      });
    });
  });
});
