import {
  reqClear,
  reqAuthRegister,
  reqQuizCreate,
  reqQuizInfo,
  reqQuizQuestionCreate,
} from './wrappers';
import { AuthSuccess, QuizIdReturn, QuestionIdReturn, QuizInfo } from '../interfaces';

// Reusable Test Data
// User details for creating test accounts
const USER_ONE = {
  email: 'test.user@email.com',
  password: 'Password123!',
  nameFirst: 'Test',
  nameLast: 'User',
};

const USER_TWO = {
  email: 'another.user@email.com',
  password: 'AnotherPassword123!',
  nameFirst: 'Another',
  nameLast: 'User',
};

// Quiz details for setup
const QUIZ_ONE = {
  name: 'My First Quiz',
  description: 'A quiz about general knowledge.',
};

// A valid question body for success case testing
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

// Test Suite: POST /v1/admin/quiz/{quizid}/question
describe('POST /v1/admin/quiz/{quizid}/question: reqQuizQuestionCreate', () => {
  // State variables to hold sessions and IDs created during setup
  let session: string;
  let quizId: number;
  let otherQuizId: number;

  // This block runs before each test to establish a clean and consistent state
  beforeEach(() => {
    reqClear();
    // Register a primary user and create a quiz for them
    const userOneRes = reqAuthRegister(
      USER_ONE.email, USER_ONE.password, USER_ONE.nameFirst, USER_ONE.nameLast
    );
    session = (userOneRes.body as AuthSuccess).session;
    const quizOneRes = reqQuizCreate(session, QUIZ_ONE.name, QUIZ_ONE.description);
    quizId = (quizOneRes.body as QuizIdReturn).quizId;

    // Register a secondary user and create a quiz for them to test ownership errors
    const userTwoRes = reqAuthRegister(
      USER_TWO.email, USER_TWO.password, USER_TWO.nameFirst, USER_TWO.nameLast
    );
    const otherSession = (userTwoRes.body as AuthSuccess).session;
    const otherQuizRes = reqQuizCreate(otherSession, 'Another Quiz', 'Another desc');
    otherQuizId = (otherQuizRes.body as QuizIdReturn).quizId;
  });

  // Success Case Tests (200 OK)
  describe('Success Case Tests', () => {
    // Basic success: check return shape
    test('Returns the correct questionId and a 200 status code on valid creation', () => {
      const res = reqQuizQuestionCreate(session, quizId, VALID_QUESTION_BODY);

      expect(res.statusCode).toBe(200);
      expect(res.body).toStrictEqual({
        questionId: expect.any(Number),
      });
    });

    // Side effect verification: check that the quiz state is updated correctly
    test('Correctly updates quiz details after adding a question', () => {
      // Get quiz info before to check timeLastEdited update
      const infoBeforeRes = reqQuizInfo(session, quizId);
      const timeBeforeCreation = (infoBeforeRes.body as QuizInfo).timeLastEdited;

      // Create the new question
      const createRes = reqQuizQuestionCreate(session, quizId, VALID_QUESTION_BODY);
      const questionId = (createRes.body as QuestionIdReturn).questionId;

      // Fetch the updated quiz info to verify changes
      const infoAfterRes = reqQuizInfo(session, quizId);
      expect(infoAfterRes.statusCode).toBe(200);
      const quizDetails = infoAfterRes.body as QuizInfo;

      // Check quiz-level properties have been updated
      expect(quizDetails.numQuestions).toBe(1);
      expect(quizDetails.duration).toBe(VALID_QUESTION_BODY.duration);
      expect(quizDetails.timeLastEdited).toBeGreaterThanOrEqual(timeBeforeCreation);

      // Check the created question details are correct
      expect(quizDetails.questions).toHaveLength(1);
      const createdQuestion = quizDetails.questions[0];
      expect(createdQuestion).toMatchObject({
        questionId: questionId,
        question: VALID_QUESTION_BODY.question,
        duration: VALID_QUESTION_BODY.duration,
        points: VALID_QUESTION_BODY.points,
        thumbnailUrl: VALID_QUESTION_BODY.thumbnailUrl,
      });

      // Verify the answers array is also correct
      expect(createdQuestion.answers).toHaveLength(VALID_QUESTION_BODY.answers.length);
      expect(createdQuestion.answers).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ answer: 'Canberra', correct: true }),
          expect.objectContaining({ answer: 'Sydney', correct: false }),
        ])
      );
    });
  });
});