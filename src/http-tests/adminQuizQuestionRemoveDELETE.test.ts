import { reqQuizCreate, reqAuthRegister, reqQuizQuestionCreate, reqQuizInfo, reqClear, reqQuizQuestionRemove } from './wrappers';
import { AuthSuccess, QuizIdReturn, QuestionIdReturn, QuizInfo } from '../interfaces';

// Reusable Test Data

// User details for creating test accounts
const VALID_EMAIL = 'funky.email@gmail.com';
const ANOTHER_VALID_EMAIL = 'cool.email@gmail.com';
const VALID_PASSWORD = 'Averyvalidpassword3';
const VALID_USER_NAME = 'Yuva';
const VALID_USER_LAST_NAME = 'Nagia';

// An arbitrary session for error testing
const INVALID_SESSION = 'invalid-session-token';

// Quiz names and descriptions for various test scenarios
const QUIZ_NAME = 'Yuva quiz';
const QUIZ_NAME2 = 'Yuva quiz2';
const ANOTHER_QUIZ_NAME = 'Yuva quiz3';
const VALID_DESCRIPTION = 'a very nice description';

// An arbitrary session for error testing
const NON_EXISTENT_SESSION = '123141323132';

// An arbitrary Id for error testing
const NON_EXISTENT_QUIZ_ID = 123141323132;

// Can be used for creating a valid question
const VALID_QUESTION_BODY = {
  question: 'What is the capital of Australia?',
  duration: 10,
  points: 5,
  thumbnailUrl: 'http://valid.com/image.jpg',
  answers: [
    { answer: 'Sydney', correct: false },
    { answer: 'Melbourne', correct: false },
    { answer: 'Canberra', correct: true },
  ]
};

// reqQuizQuestionCreate(session: string, quizId: number, questionBody: object)
describe('Tests for reqQuizQuestionRemove', () => {
  let firstUserSession: string, firstQuiz1: number, firstQuiz2: number, secondQuiz1: number, secondUserSession: string;
  let quiz1Question1: number, quiz2Question1: number, quiz2Question2: number, quiz2Question3: number;
  // Define the data that the tests will use
  beforeEach(() => {
    // Clear all existing data
    const clear = reqClear();
    expect(clear.statusCode).toBe(200);

    let res = reqAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    );
    expect(res.statusCode).toBe(200);
    firstUserSession = (res.body as AuthSuccess).session;

    res = reqQuizCreate(
      firstUserSession,
      QUIZ_NAME,
      VALID_DESCRIPTION
    );
    expect(res.statusCode).toBe(200);
    firstQuiz1 = (res.body as QuizIdReturn).quizId;

    res = reqQuizQuestionCreate(
      firstUserSession,
      firstQuiz1,
      VALID_QUESTION_BODY
    );
    expect(res.statusCode).toBe(200);
    quiz1Question1 = (res.body as QuestionIdReturn).questionId;

    res = reqQuizCreate(
      firstUserSession,
      ANOTHER_QUIZ_NAME,
      VALID_DESCRIPTION
    );
    expect(res.statusCode).toBe(200);
    firstQuiz2 = (res.body as QuizIdReturn).quizId;

    res = reqQuizQuestionCreate(
      firstUserSession,
      firstQuiz2,
      VALID_QUESTION_BODY
    );
    expect(res.statusCode).toBe(200);
    quiz2Question1 = (res.body as QuestionIdReturn).questionId;

    res = reqQuizQuestionCreate(
      firstUserSession,
      firstQuiz2,
      VALID_QUESTION_BODY
    );
    expect(res.statusCode).toBe(200);
    quiz2Question2 = (res.body as QuestionIdReturn).questionId;

    res = reqQuizQuestionCreate(
      firstUserSession,
      firstQuiz2,
      VALID_QUESTION_BODY
    );
    expect(res.statusCode).toBe(200);
    quiz2Question3 = (res.body as QuestionIdReturn).questionId;

    res = reqAuthRegister(
      ANOTHER_VALID_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    );
    expect(res.statusCode).toBe(200);
    secondUserSession = (res.body as AuthSuccess).session;

    res = reqQuizCreate(
      secondUserSession,
      QUIZ_NAME2,
      VALID_DESCRIPTION
    );
    expect(res.statusCode).toBe(200);
    secondQuiz1 = (res.body as QuizIdReturn).quizId;
    // firstUserSession has quizzes: firstQuiz1, firstQuiz2. Only these quizzes have questions
    // secondUserSession has quizzes: secondQuiz1
  });

  describe('Success cases', () => {
    // Test that the return is an empty object on success
    test('check that reqQuizQuestionRemove returns empty object', () => {
      const res = reqQuizQuestionRemove(firstUserSession, firstQuiz1, quiz1Question1);
      expect(res.statusCode).toStrictEqual(200);
      expect(res.body).toStrictEqual({});
    });

    // Removing the only question in a quiz from a user should result in an empty quiz
    test('Remove the only quiz so QuizList shows an empty list', () => {
      let res = reqQuizQuestionRemove(firstUserSession, firstQuiz1, quiz1Question1);
      expect(res.statusCode).toStrictEqual(200);
      res = reqQuizInfo(secondUserSession, firstQuiz1);
      const quizDetails = res.body as QuizInfo;
      expect(quizDetails.questions).toStrictEqual([]);
    });

    // Removing the middle of three questions should leave the other questions in the list
    test('Remove middle quiz so QuizInfo shows 2 Questions in the same order', () => {
      let res = reqQuizQuestionRemove(firstUserSession, firstQuiz2, quiz2Question2);
      expect(res.statusCode).toStrictEqual(200);
      res = reqQuizInfo(firstUserSession, firstQuiz2);
      const quizDetails = res.body as QuizInfo;
      expect(quizDetails.questions).toStrictEqual(
        [{
            questionId: quiz2Question1,
            question: VALID_QUESTION_BODY.question,
            duration: VALID_QUESTION_BODY.duration,
            points: VALID_QUESTION_BODY.points,
            thumbnailUrl: VALID_QUESTION_BODY.thumbnailUrl,
        }, {
            questionId: quiz2Question3,
            question: VALID_QUESTION_BODY.question,
            duration: VALID_QUESTION_BODY.duration,
            points: VALID_QUESTION_BODY.points,
            thumbnailUrl: VALID_QUESTION_BODY.thumbnailUrl,
        }]);
    });

    // Remove the last quiz added so the quiz list should include the first quiz
    test('Remove last quiz so Quizlist shows 1 quiz left', () => {
      let res = reqQuizQuestionRemove(firstUserSession, firstQuiz2, quiz2Question3);
      expect(res.statusCode).toStrictEqual(200);
      res = reqQuizInfo(firstUserSession, firstQuiz2);
      const quizDetails = res.body as QuizInfo;
      expect(quizDetails.questions).toStrictEqual(
        [{
            questionId: quiz2Question1,
            question: VALID_QUESTION_BODY.question,
            duration: VALID_QUESTION_BODY.duration,
            points: VALID_QUESTION_BODY.points,
            thumbnailUrl: VALID_QUESTION_BODY.thumbnailUrl,
        }, {
            questionId: quiz2Question2,
            question: VALID_QUESTION_BODY.question,
            duration: VALID_QUESTION_BODY.duration,
            points: VALID_QUESTION_BODY.points,
            thumbnailUrl: VALID_QUESTION_BODY.thumbnailUrl,
        }]
      );
    });

    // check that the quiz timeLastUpdated is updated after removing the question. 
    test('Remove last quiz so Quizlist shows 1 quiz left', () => {
      let res = reqQuizInfo(firstUserSession, firstQuiz2);
      const initialTime = (res.body as QuizInfo).timeLastEdited;
      res = reqQuizQuestionRemove(firstUserSession, firstQuiz2, quiz2Question3);
      expect(res.statusCode).toStrictEqual(200);
      res = reqQuizInfo(firstUserSession, firstQuiz2);
      const quizDetails = res.body as QuizInfo;
      expect(quizDetails.questions).toStrictEqual(
        [{
            questionId: quiz2Question1,
            question: VALID_QUESTION_BODY.question,
            duration: VALID_QUESTION_BODY.duration,
            points: VALID_QUESTION_BODY.points,
            thumbnailUrl: VALID_QUESTION_BODY.thumbnailUrl,
        }, {
            questionId: quiz2Question2,
            question: VALID_QUESTION_BODY.question,
            duration: VALID_QUESTION_BODY.duration,
            points: VALID_QUESTION_BODY.points,
            thumbnailUrl: VALID_QUESTION_BODY.thumbnailUrl,
        }]
      );
      expect(initialTime).toBeLessThanOrEqual(quizDetails.timeLastEdited);
    });

    // Test removing all quizzes from a user consecutively
    test('Remove multiple quizzes so there is none left', () => {
      let res = reqQuizQuestionRemove(firstUserSession, firstQuiz1, quiz2Question1);
      expect(res.statusCode).toStrictEqual(200);
      res = reqQuizQuestionRemove(firstUserSession, firstQuiz2, quiz2Question2);
      expect(res.statusCode).toStrictEqual(200);
      res = reqQuizQuestionRemove(firstUserSession, firstQuiz2, quiz2Question3);
      expect(res.statusCode).toStrictEqual(200);
      res = reqQuizInfo(firstUserSession, firstQuiz2);
      const quizDetails = res.body as QuizInfo;
      expect(quizDetails.questions).toStrictEqual([]);
    });
  });

  describe('Fail cases', () => {
    // Test that an error is returned for a session not found
    test('UserId does not exist', () => {
      const res = reqQuizQuestionRemove(NON_EXISTENT_SESSION, firstQuiz1, quiz1Question1);
      expect(res.statusCode).toStrictEqual(401);
      expect(res.body).toStrictEqual({
        error: 'UNAUTHORISED',
        message: expect.any(String)
      });
    });

    // Test that an error is returned for a non-existent quiz ID
    test('QuizId does not match an existing quiz', () => {
      const res = reqQuizQuestionRemove(firstUserSession, NON_EXISTENT_QUIZ_ID, quiz1Question1);
      expect(res.statusCode).toStrictEqual(403);

      expect(res.body).toStrictEqual({
        error: 'INVALID_QUIZ_ID',
        message: expect.any(String)
      });
    });

    // Test that an error is returned when the quiz ID does not belong to the user
    test('QuizId does not match the given Session', () => {
      const res = reqQuizQuestionRemove(secondUserSession, secondQuiz1, quiz2Question1);
      expect(res.statusCode).toStrictEqual(403);

      expect(res.body).toStrictEqual({
        error: 'INVALID_QUIZ_ID',
        message: expect.any(String)
      });
    });

    // Test that an error is returned when the question ID doesn't belong to the quiz.
    test('QuizId does not match the given Session', () => {
      const res = reqQuizQuestionRemove(firstUserSession, secondQuiz1, quiz1Question1);
      expect(res.statusCode).toStrictEqual(400);

      expect(res.body).toStrictEqual({
        error: 'INVALID_QUIZ_ID',
        message: expect.any(String)
      });
    });
  });
});
