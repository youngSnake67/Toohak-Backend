import {
  reqClear,
  reqAuthRegister,
  reqQuizCreate,
  reqQuizInfo
} from './wrappers';
import {
  AuthSuccess,
  QuizIdReturn,
  ErrorObject,
  QuizInfo,
} from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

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
const INVALID_SESSION = 'invalid';

describe('Success test cases', () => {
  let session: string;

  // Reset the state of the application before running tests according to spec
  // and set universal session
  beforeEach(() => {
    reqClear();
    const res = reqAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    const body = res.body as AuthSuccess;
    session = body.session;
  });

  // A valid user can create a quiz with a valid name and description
  // Function is expected to return a unique quizId
  test('Valid user successfully creates a quiz with valid inputs', () => {
    const quiz = reqQuizCreate(session, VALID_NAME, VALID_DESC);

    expect(quiz.body).toStrictEqual({ quizId: expect.any(Number) });
    expect(quiz.statusCode).toStrictEqual(HTTP_STATUS.OK);
  });

  // Test the state of a newly created quiz using the QuizInfo interface
  test('Quiz info for a newly created quiz is correct', () => {
    // Get present time to verify timestamps
    const timeBeforeRequest = Math.floor(Date.now() / 1000);

    // Create quiz
    const createRes = reqQuizCreate(session, VALID_NAME, VALID_DESC);
    const createBody = createRes.body as QuizIdReturn;
    const quizId = createBody.quizId;

    // Get quiz info
    const infoRes = reqQuizInfo(session, quizId);
    const infoBody = infoRes.body as QuizInfo;

    expect(infoRes.statusCode).toStrictEqual(HTTP_STATUS.OK);

    // Timestamps should be within 1 second inclusive
    expect(infoBody.timeCreated).toBeGreaterThanOrEqual(timeBeforeRequest);
    expect(infoBody.timeCreated).toBeLessThanOrEqual(timeBeforeRequest + 1);
    expect(infoBody.timeLastEdited).toStrictEqual(infoBody.timeCreated);

    // Check other properties based on the updated QuizInfo interface
    expect(infoBody).toStrictEqual({
      quizId: quizId,
      name: VALID_NAME,
      timeCreated: expect.any(Number),
      timeLastEdited: expect.any(Number),
      description: VALID_DESC,
      numQuestions: 0,
      thumbnailUrl: '',
      questions: [],
      timeLimit: 0,
    });
  });

  // A valid user can create a quiz of name that is exactly 3 characters
  // Function is expected to return a unique quizId
  test('Valid user successfully creates a quiz with a 3 character name', () => {
    const res = reqQuizCreate(session, THREE_CHAR_NAME, VALID_DESC);

    expect(res.body as QuizIdReturn).toStrictEqual({ quizId: expect.any(Number) });
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
  });

  // A valid user can create a quiz of name that is exactly 30 characters
  // Function is expected to return a unique quizId
  test('Valid user successfully creates a quiz with a 30 character name', () => {
    const res = reqQuizCreate(session, THIRTY_CHAR_NAME, VALID_DESC);

    expect(res.body as QuizIdReturn).toStrictEqual({ quizId: expect.any(Number) });
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
  });

  // A valid user can create a quiz with an empty description
  // Function is expected to return a unique quizId
  test('Valid user successfully creates a quiz with an empty description', () => {
    const res = reqQuizCreate(session, VALID_NAME, NO_DESC);

    expect(res.body as QuizIdReturn).toStrictEqual({ quizId: expect.any(Number) });
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
  });

  // A valid user can create a quiz with a desciption that is exactly 100 characters long
  // Function is expected to return a unique quizId
  test('Valid user successfully creates a quiz with a 100 character long description', () => {
    const res = reqQuizCreate(session, VALID_NAME, HUNDRED_CHAR);

    expect(res.body as QuizIdReturn).toStrictEqual({ quizId: expect.any(Number) });
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
  });

  // A valid user can create a multiple unique quizzes
  // Functions are expected to return unique quizIds
  test('Valid user successfully creates more than one quiz that each have unique quizIds', () => {
    const res1 = reqQuizCreate(session, VALID_NAME, VALID_DESC);
    const body1 = res1.body as QuizIdReturn;
    expect(res1.statusCode).toStrictEqual(HTTP_STATUS.OK);

    const res2 = reqQuizCreate(session, SECOND_VALID_NAME, VALID_DESC);
    const body2 = res2.body as QuizIdReturn;
    expect(res2.statusCode).toStrictEqual(HTTP_STATUS.OK);

    expect(body1.quizId).not.toStrictEqual(body2.quizId);
  });
});

describe('Error test cases', () => {
  let session: string;

  // Reset the state of the application before running tests according to spec
  // and set universal session
  beforeEach(() => {
    reqClear();
    const res = reqAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    const body = res.body as AuthSuccess;
    session = body.session;
  });

  // Error handling UNAUTHORISED
  // i.e. Fails to create quiz with an invalid session
  test('Invalid/non-existent session attempts to create a quiz', () => {
    const res = reqQuizCreate(INVALID_SESSION, VALID_NAME, VALID_DESC);

    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.UNAUTHORISED,
      message: expect.any(String),
    });
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
  });

  // Error handling INVALID_QUIZ_NAME
  // i.e. Fails to create a quiz - name shorter than 3 characters
  test('User attempts to create a quiz with a name shorter than 3 characters', () => {
    const res = reqQuizCreate(session, SHORT_NAME, VALID_DESC);

    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INVALID_QUIZ_NAME,
      message: expect.any(String),
    });
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
  });

  // Error handling INVALID_QUIZ_NAME
  // i.e. Fails to create a quiz - name longer than 30 characters
  test('User attempts to create a quiz with a name longer than 30 characters', () => {
    const res = reqQuizCreate(session, LONG_NAME, VALID_DESC);

    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INVALID_QUIZ_NAME,
      message: expect.any(String),
    });
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
  });

  // Error handling INVALID_QUIZ_NAME
  // i.e. Fails to create a quiz - name contains invalid characters
  test('User attempts to create a quiz with a name that has invalid characters', () => {
    const res = reqQuizCreate(session, INVALID_CHAR_NAME, VALID_DESC);

    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INVALID_QUIZ_NAME,
      message: expect.any(String),
    });
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
  });

  // Error handling DUPLICATE_QUIZ_NAME
  // i.e. Fails to create a quiz with a name that another quiz already has
  test('User attempts to create a quiz with a duplicate name they used for a previously created quiz', () => {
    reqQuizCreate(session, VALID_NAME, VALID_DESC);
    const res = reqQuizCreate(session, VALID_NAME, VALID_DESC);

    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.DUPLICATE_QUIZ_NAME,
      message: expect.any(String),
    });
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
  });

  // Error handling INVALID_DESCRIPTION
  // i.e. Fails to create a quiz with a description longer than 100 characters
  test('User attempts to create a quiz with a description longer than 100 characters', () => {
    const res = reqQuizCreate(session, VALID_NAME, OVER_HUNDRED_CHAR);

    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INVALID_DESCRIPTION,
      message: expect.any(String),
    });
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
  });
});
