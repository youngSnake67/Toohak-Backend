import { adminQuizQuestionCreate, adminQuizCreate, adminQuizInfo } from '../quiz';
import { adminAuthRegister } from '../auth';
import { clear } from '../other';
import { getUserIdFromSession } from '../sessions';
import { AuthSuccess, QuizIdReturn, QuestionIdReturn, QuizInfo, ErrorObject } from '../interfaces';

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
    { answer: 'Sydney', correct: false, colour: 'red' },
    { answer: 'Melbourne', correct: false, colour: 'blue' },
    { answer: 'Canberra', correct: true, colour: 'green' },
  ]
};

// Test suite for adminQuizQuestionCreate
describe('adminQuizQuestionCreate', () => {
  // State variables to hold IDs created during setup
  let userId: number;
  let quizId: number;
  let otherQuizId: number;

  // This block runs before each test to establish a clean and consistent state
  beforeEach(() => {
    clear();
    // Register a primary user and create a quiz for them
    const userOneSession = (adminAuthRegister(
      USER_ONE.email, USER_ONE.password, USER_ONE.nameFirst, USER_ONE.nameLast
    ) as AuthSuccess).session;
    userId = getUserIdFromSession(userOneSession) as number;
    quizId = (adminQuizCreate(userId, QUIZ_ONE.name, QUIZ_ONE.description) as QuizIdReturn).quizId;

    // Register a secondary user and create a quiz for them to test ownership errors
    const userTwoSession = (adminAuthRegister(
      USER_TWO.email, USER_TWO.password, USER_TWO.nameFirst, USER_TWO.nameLast
    ) as AuthSuccess).session;
    const otherUserId = getUserIdFromSession(userTwoSession) as number;
    otherQuizId = (adminQuizCreate(otherUserId, 'Another Quiz', 'Another desc') as QuizIdReturn).quizId;
  });

  // Success Case Tests
  describe('Success Case Tests', () => {
    // Test that the function returns the correct shape on a valid request
    test('Returns a new questionId on successful creation', () => {
      const result = adminQuizQuestionCreate(userId, quizId, VALID_QUESTION_BODY) as QuestionIdReturn;
      expect(result).toStrictEqual({
        questionId: expect.any(Number),
      });
    });

    // Verify that all quiz properties are correctly updated after adding a question
    test('Correctly updates quiz details (questions, numQuestions, duration, lastEdited)', () => {
      const timeBeforeCreation = Math.floor(Date.now() / 1000);
      const result = adminQuizQuestionCreate(userId, quizId, VALID_QUESTION_BODY) as QuestionIdReturn;
      const quizDetails = adminQuizInfo(userId, quizId) as QuizInfo;

      // Check quiz-level properties
      expect(quizDetails.numQuestions).toBe(1);
      expect(quizDetails.duration).toBe(VALID_QUESTION_BODY.duration);
      expect(quizDetails.timeLastEdited).toBeGreaterThanOrEqual(timeBeforeCreation);

      // Check the created question details
      expect(quizDetails.questions).toHaveLength(1);
      const createdQuestion = quizDetails.questions[0];
      expect(createdQuestion).toMatchObject({
        questionId: result.questionId,
        question: VALID_QUESTION_BODY.question,
        duration: VALID_QUESTION_BODY.duration,
        points: VALID_QUESTION_BODY.points,
        thumbnailUrl: VALID_QUESTION_BODY.thumbnailUrl,
      });

      // Check answers, ignoring answerId as it's generated
      const createdAnswers = createdQuestion.answers.map(({ answerId, ...rest }) => rest);
      expect(createdAnswers).toEqual(VALID_QUESTION_BODY.answers);
    });
  });
});