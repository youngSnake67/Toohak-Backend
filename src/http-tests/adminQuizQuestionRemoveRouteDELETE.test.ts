import { reqQuizCreate, reqAuthRegister, reqQuizQuestionCreate, reqQuizInfo, reqClear, reqQuizQuestionRemove, reqQuizGameStart } from './wrappers';
import { AuthSuccess, QuizIdReturn, QuestionIdReturn, QuizInfo } from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

// Reusable Test Data

// User details for creating test accounts
const VALID_EMAIL = 'funky.email@gmail.com';
const ANOTHER_VALID_EMAIL = 'cool.email@gmail.com';
const VALID_PASSWORD = 'Averyvalidpassword3';
const VALID_USER_NAME = 'Yuva';
const VALID_USER_LAST_NAME = 'Nagia';

// Quiz names and descriptions for various test scenarios
const QUIZ_NAME = 'Yuva quiz';
const ANOTHER_QUIZ_NAME = 'Yuva quiz3';
const VALID_DESCRIPTION = 'a very nice description';

// An arbitrary session for error testing
const NON_EXISTENT_SESSION = '123141323132';

// An arbitrary Id for error testing
const NON_EXISTENT_QUIZ_ID = 123141323132;

// Can be used for creating a valid question
const VALID_QUESTION_BODY = {
  question: 'What is the capital of Australia?',
  timeLimit: 10,
  points: 5,
  thumbnailUrl: 'http://valid.com/image.jpg',
  answerOptions: [
    { answer: 'Sydney', correct: false },
    { answer: 'Melbourne', correct: false },
    { answer: 'Canberra', correct: true },
  ]
};

// reqQuizQuestionCreate(session: string, quizId: number, questionBody: object)
describe('Tests for reqQuizQuestionRemove', () => {
  let firstUserSession: string, firstQuiz1: number, firstQuiz2: number, secondUserSession: string;
  let quiz1Question1: number, quiz2Question1: number, quiz2Question2: number, quiz2Question3: number;
  // Define the data that the tests will use
  beforeEach(() => {
    // Clear all existing data
    const clear = reqClear();
    expect(clear.statusCode).toBe(HTTP_STATUS.OK);

    let res = reqAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    );
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    firstUserSession = (res.body as AuthSuccess).session;

    res = reqQuizCreate(
      firstUserSession,
      QUIZ_NAME,
      VALID_DESCRIPTION
    );
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    firstQuiz1 = (res.body as QuizIdReturn).quizId;

    res = reqQuizQuestionCreate(
      firstUserSession,
      firstQuiz1,
      VALID_QUESTION_BODY
    );
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    quiz1Question1 = (res.body as QuestionIdReturn).questionId;

    res = reqQuizCreate(
      firstUserSession,
      ANOTHER_QUIZ_NAME,
      VALID_DESCRIPTION
    );
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    firstQuiz2 = (res.body as QuizIdReturn).quizId;

    res = reqQuizQuestionCreate(
      firstUserSession,
      firstQuiz2,
      VALID_QUESTION_BODY
    );
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    quiz2Question1 = (res.body as QuestionIdReturn).questionId;

    res = reqQuizQuestionCreate(
      firstUserSession,
      firstQuiz2,
      VALID_QUESTION_BODY
    );
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    quiz2Question2 = (res.body as QuestionIdReturn).questionId;

    res = reqQuizQuestionCreate(
      firstUserSession,
      firstQuiz2,
      VALID_QUESTION_BODY
    );
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    quiz2Question3 = (res.body as QuestionIdReturn).questionId;

    res = reqAuthRegister(
      ANOTHER_VALID_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    );
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    secondUserSession = (res.body as AuthSuccess).session;

    // firstUserSession has quizzes: firstQuiz1, firstQuiz2. Only these quizzes have questions
    // secondUserSession has quizzes: secondQuiz1
  });

  describe('Success cases', () => {
    const sortedExpectedAnswerOptions = [
      { answerId: expect.any(Number), answer: 'Canberra', correct: true, colour: expect.any(String) },
      { answerId: expect.any(Number), answer: 'Melbourne', correct: false, colour: expect.any(String) },
      { answerId: expect.any(Number), answer: 'Sydney', correct: false, colour: expect.any(String) },
    ];
    // Test that the return is an empty object on success
    test('check that reqQuizQuestionRemove returns empty object', () => {
      const res = reqQuizQuestionRemove(firstUserSession, firstQuiz1, quiz1Question1);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(res.body).toStrictEqual({});
    });

    // Removing the only question in a quiz from a user should result in an empty quiz
    test('Remove the only question so QuizInfo shows an empty list', () => {
      let res = reqQuizQuestionRemove(firstUserSession, firstQuiz1, quiz1Question1);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      res = reqQuizInfo(firstUserSession, firstQuiz1);
      const quizDetails = res.body as QuizInfo;
      expect(quizDetails.questions).toStrictEqual([]);
    });

    // Removing the middle of three questions should leave the other questions in the list
    test('Remove middle quiz so QuizInfo shows 2 Questions in the same order', () => {
      let res = reqQuizQuestionRemove(firstUserSession, firstQuiz2, quiz2Question2);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      res = reqQuizInfo(firstUserSession, firstQuiz2);
      const quizDetails = res.body as QuizInfo;
      quizDetails.questions.forEach(q => q.answerOptions.sort((a, b) => a.answer.localeCompare(b.answer)));
      expect(quizDetails.questions).toStrictEqual(
        [{
          questionId: quiz2Question1,
          question: VALID_QUESTION_BODY.question,
          timeLimit: VALID_QUESTION_BODY.timeLimit,
          points: VALID_QUESTION_BODY.points,
          thumbnailUrl: VALID_QUESTION_BODY.thumbnailUrl,
          answerOptions: sortedExpectedAnswerOptions,
        }, {
          questionId: quiz2Question3,
          question: VALID_QUESTION_BODY.question,
          timeLimit: VALID_QUESTION_BODY.timeLimit,
          points: VALID_QUESTION_BODY.points,
          thumbnailUrl: VALID_QUESTION_BODY.thumbnailUrl,
          answerOptions: sortedExpectedAnswerOptions,
        }]);
    });

    // Remove the last quiz added so the quiz list should include the first quiz
    test('Remove last quiz so QuizInfo shows 1 question left', () => {
      let res = reqQuizQuestionRemove(firstUserSession, firstQuiz2, quiz2Question3);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      res = reqQuizInfo(firstUserSession, firstQuiz2);
      const quizDetails = res.body as QuizInfo;
      quizDetails.questions.forEach(q => q.answerOptions.sort((a, b) => a.answer.localeCompare(b.answer)));
      expect(quizDetails.questions).toStrictEqual(
        [{
          questionId: quiz2Question1,
          question: VALID_QUESTION_BODY.question,
          timeLimit: VALID_QUESTION_BODY.timeLimit,
          points: VALID_QUESTION_BODY.points,
          thumbnailUrl: VALID_QUESTION_BODY.thumbnailUrl,
          answerOptions: sortedExpectedAnswerOptions,
        }, {
          questionId: quiz2Question2,
          question: VALID_QUESTION_BODY.question,
          timeLimit: VALID_QUESTION_BODY.timeLimit,
          points: VALID_QUESTION_BODY.points,
          thumbnailUrl: VALID_QUESTION_BODY.thumbnailUrl,
          answerOptions: sortedExpectedAnswerOptions,
        }]
      );
    });

    // check that the quiz timeLastUpdated is updated after removing the question.
    test('Remove last quiz so Quizinfo shows 2 questions left', () => {
      let res = reqQuizInfo(firstUserSession, firstQuiz2);
      const initialTime = (res.body as QuizInfo).timeLastEdited;
      res = reqQuizQuestionRemove(firstUserSession, firstQuiz2, quiz2Question3);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      res = reqQuizInfo(firstUserSession, firstQuiz2);
      const quizDetails = res.body as QuizInfo;
      quizDetails.questions.forEach(q => q.answerOptions.sort((a, b) => a.answer.localeCompare(b.answer)));
      expect(quizDetails.questions).toStrictEqual(
        [{
          questionId: quiz2Question1,
          question: VALID_QUESTION_BODY.question,
          timeLimit: VALID_QUESTION_BODY.timeLimit,
          points: VALID_QUESTION_BODY.points,
          thumbnailUrl: VALID_QUESTION_BODY.thumbnailUrl,
          answerOptions: sortedExpectedAnswerOptions,
        }, {
          questionId: quiz2Question2,
          question: VALID_QUESTION_BODY.question,
          timeLimit: VALID_QUESTION_BODY.timeLimit,
          points: VALID_QUESTION_BODY.points,
          thumbnailUrl: VALID_QUESTION_BODY.thumbnailUrl,
          answerOptions: sortedExpectedAnswerOptions,
        }]
      );
      expect(initialTime).toBeLessThanOrEqual(quizDetails.timeLastEdited);
    });

    // Test removing all questions from a quiz consecutively
    test('Remove multiple questions so there is none left', () => {
      let res = reqQuizQuestionRemove(firstUserSession, firstQuiz2, quiz2Question1);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      res = reqQuizQuestionRemove(firstUserSession, firstQuiz2, quiz2Question2);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      res = reqQuizQuestionRemove(firstUserSession, firstQuiz2, quiz2Question3);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      res = reqQuizInfo(firstUserSession, firstQuiz2);
      const quizDetails = res.body as QuizInfo;
      expect(quizDetails.questions).toStrictEqual([]);
    });
  });

  describe('Fail cases', () => {
    // Missing session header should return UNAUTHORISED
    test('Returns UNAUTHORISED when session header is missing', () => {
      const response = reqQuizQuestionRemove('', firstQuiz1, quiz1Question1);
      expect(response.statusCode).toBe(HTTP_STATUS.UNAUTHORISED);
      expect(response.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });

    // Test that an error is returned for a session not found
    test('UserId does not exist', () => {
      const res = reqQuizQuestionRemove(NON_EXISTENT_SESSION, firstQuiz1, quiz1Question1);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String)
      });
    });

    // Test that an error is returned for a non-existent quiz ID
    test('QuizId does not match an existing quiz', () => {
      const res = reqQuizQuestionRemove(firstUserSession, NON_EXISTENT_QUIZ_ID, quiz1Question1);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);

      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_QUIZ_ID,
        message: expect.any(String)
      });
    });

    // Test that an error is returned when the quiz ID does not belong to the user
    test('QuizId does not match the given Session', () => {
      const res = reqQuizQuestionRemove(secondUserSession, firstQuiz1, quiz1Question1);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);

      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_QUIZ_ID,
        message: expect.any(String)
      });
    });

    // Test that an error is returned when the question ID doesn't belong to the quiz.
    test('QuestionId does not match the given Session', () => {
      const res = reqQuizQuestionRemove(firstUserSession, firstQuiz1, quiz2Question1);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);

      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_QUESTION_ID,
        message: expect.any(String)
      });
    });

    test('Returns ACTIVE_GAME_EXISTS when a non-ended game exists for this quiz', () => {
      // Start a new game for the quiz
      const game = reqQuizGameStart(firstUserSession, firstQuiz1, { autoStartNum: 1 });
      expect(game.statusCode).toBe(HTTP_STATUS.OK);

      // Attempt to remove a question while the game is active
      const res = reqQuizQuestionRemove(firstUserSession, firstQuiz1, quiz1Question1);

      // Expect the correct error response
      expect(res.statusCode).toBe(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.ACTIVE_GAME_EXISTS,
        message: expect.any(String),
      });
    });
  });
});
