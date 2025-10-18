import { adminAuthRegister } from '../auth';
import { adminQuizCreate } from '../quiz';
import { clear } from '../other';
import { AuthSuccessV1, ErrorObject, QuizIdReturn } from '../interfaces';

// Main user variables
const USER_EMAIL = 'z5476687@unsw.edu.au';
const USER_PASSWORD = 'Iamkimchhoeu123';
const NAME_FIRST = 'Kim';
const NAME_LAST = 'Chhoeu';

// Test specific variables
const VALID_NAME = 'Valid quiz';
const SECOND_VALID_NAME = 'Valid quiz 2';
const VALID_DESC = 'Valid quiz description';

// Name length boundary tests
const THREE_CHAR_NAME = 'Dog';
const THIRTY_CHAR_NAME = 'AQuizNameThatIs30CharactersLng';
const SHORT_NAME = 'Hi';
const LONG_NAME = 'Super long name longer than 30 characters';

// Description length boundary tests
const NO_DESC = '';
const HUNDRED_CHAR = 'a'.repeat(100);
const OVER_HUNDRED_CHAR = 'a'.repeat(101);

// Invalid input tests
const INVALID_CHAR_NAME = 'Invalid@#@!';
const INVALID_USERID = -1;

describe('Success test cases', () => {
  // Reset the state of the application before running tests according to spec
  beforeEach(() => {
    clear();
  });

  // A valid user can create a quiz with a valid name and description
  // Function is expected to return a unique quizId
  test('Valid user successfully creates a quiz with valid inputs', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccessV1;
    const quiz = adminQuizCreate(user.userId, VALID_NAME, VALID_DESC) as QuizIdReturn;

    expect(quiz).toStrictEqual({
      quizId: expect.any(Number),
    });
  });

  // A valid user can create a quiz of name that is exactly 3 characters
  // Function is expected to return a unique quizId
  test('Valid user successfully creates a quiz with a 3 character name', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccessV1;
    const quiz = adminQuizCreate(user.userId, THREE_CHAR_NAME, VALID_DESC) as QuizIdReturn;

    expect(quiz).toStrictEqual({
      quizId: expect.any(Number),
    });
  });

  // A valid user can create a quiz of name that is exactly 30 characters
  // Function is expected to return a unique quizId
  test('Valid user successfully creates a quiz with a 30 character name', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccessV1;
    const quiz = adminQuizCreate(user.userId, THIRTY_CHAR_NAME, VALID_DESC) as QuizIdReturn;

    expect(quiz).toStrictEqual({
      quizId: expect.any(Number),
    });
  });

  // A valid user can create a quiz with an empty description
  // Function is expected to return a unique quizId
  test('Valid user successfully creates a quiz with an empty description', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccessV1;
    const quiz = adminQuizCreate(user.userId, VALID_NAME, NO_DESC) as QuizIdReturn;

    expect(quiz).toStrictEqual({
      quizId: expect.any(Number),
    });
  });

  // A valid user can create a quiz with a desciption that is exactly 100 characters long
  // Function is expected to return a unique quizId
  test('Valid user successfully creates a quiz with a 100 character long description', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccessV1;
    const quiz = adminQuizCreate(user.userId, VALID_NAME, HUNDRED_CHAR) as QuizIdReturn;

    expect(quiz).toStrictEqual({
      quizId: expect.any(Number),
    });
  });

  // A valid user can create a multiple unique quizzes
  // Functions are expected to return unique quizIds
  test('Valid user successfully creates more than one quiz that each have unique quizIds', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccessV1;

    const quiz1 = adminQuizCreate(user.userId, VALID_NAME, VALID_DESC) as QuizIdReturn;
    const quiz2 = adminQuizCreate(user.userId, SECOND_VALID_NAME, VALID_DESC) as QuizIdReturn;

    expect(quiz1).toStrictEqual({
      quizId: expect.any(Number),
    });
    expect(quiz2).toStrictEqual({
      quizId: expect.any(Number),
    });

    // Ensure the generated IDs are not the same
    expect(quiz1.quizId).not.toStrictEqual(quiz2.quizId);
  });
});

describe('Error test cases', () => {
  // Reset the state of the application before running tests according to spec
  beforeEach(() => {
    clear();
  });

  // Error handling UNAUTHORISED
  // i.e. Fails to create quiz with an invalid userId
  test('Invalid/non-existent user attempts to create a quiz', () => {
    const userInvalid = INVALID_USERID;
    const quiz = adminQuizCreate(userInvalid, VALID_NAME, VALID_DESC) as ErrorObject;

    expect(quiz).toStrictEqual({
      error: 'UNAUTHORISED',
      message: expect.any(String)
    });
  });

  // Error handling INVALID_QUIZ_NAME
  // i.e. Fails to create a quiz - name shorter than 3 characters
  test('User attempts to create a quiz with a name shorter than 3 characters', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccessV1;
    const quiz = adminQuizCreate(user.userId, SHORT_NAME, VALID_DESC) as ErrorObject;

    expect(quiz).toStrictEqual({
      error: 'INVALID_QUIZ_NAME',
      message: expect.any(String)
    });
  });

  // Error handling INVALID_QUIZ_NAME
  // i.e. Fails to create a quiz - name longer than 30 characters
  test('User attempts to create a quiz with a name longer than 30 characters', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccessV1;
    const quiz = adminQuizCreate(user.userId, LONG_NAME, VALID_DESC) as ErrorObject;

    expect(quiz).toStrictEqual({
      error: 'INVALID_QUIZ_NAME',
      message: expect.any(String)
    });
  });

  // Error handling INVALID_QUIZ_NAME
  // i.e. Fails to create a quiz - name contains invalid characters
  test('User attempts to create a quiz with a name that has invalid characters', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccessV1;
    const quiz = adminQuizCreate(user.userId, INVALID_CHAR_NAME, VALID_DESC) as ErrorObject;

    expect(quiz).toStrictEqual({
      error: 'INVALID_QUIZ_NAME',
      message: expect.any(String)
    });
  });

  // Error handling DUPLICATE_QUIZ_NAME
  // i.e. Fails to create a quiz with a name that another quiz already has
  test('User attempts to create a quiz with a duplicate name they used for a previously created quiz', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccessV1;

    // Create the first quiz
    adminQuizCreate(user.userId, VALID_NAME, VALID_DESC);
    // Attempt to create a second quiz with the same name
    const quiz = adminQuizCreate(user.userId, VALID_NAME, VALID_DESC) as ErrorObject;

    expect(quiz).toStrictEqual({
      error: 'DUPLICATE_QUIZ_NAME',
      message: expect.any(String)
    });
  });

  // Error handling INVALID_DESCRIPTION
  // i.e. Fails to create a quiz with a description longer than 100 characters
  test('User attempts to create a quiz with a description longer than 100 characters', () => {
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccessV1;
    const quiz = adminQuizCreate(user.userId, VALID_NAME, OVER_HUNDRED_CHAR) as ErrorObject;

    expect(quiz).toStrictEqual({
      error: 'INVALID_DESCRIPTION',
      message: expect.any(String)
    });
  });
});
