import { reqQuizCreate, reqAuthRegister, reqClear, reqQuizQuestionCreate, reqPlayerJoin, reqGameStart, reqQuizGameStateUpdate, reqQuizGameInfo } from './wrappers';
import { AuthSuccess, GameIdReturn, GameStatusReturn, QuestionIdReturn, QuizIdReturn } from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

// Reusable Test Data

// User details for creating test accounts
const VALID_EMAIL = 'funky.email@gmail.com';
const ANOTHER_VALID_EMAIL = 'valid.email@gmail.com';
const VALID_PASSWORD = 'averyvalidpassword3';
const VALID_USER_NAME = 'Yuva';
const VALID_USER_LAST_NAME = 'Nagia';

// Quiz details for creating test quizzes
const QUIZ_NAME = 'Yuva quiz';
const QUIZ_NAME2 = 'Yuva quiz2';
const VALID_DESCRIPTION = 'a very nice description';

// An arbitrary ID guaranteed not to exist for error testing
const NON_EXISTENT_USER_ID = 'ajhsbdkashdkasdfsndjf';

// game details to start the game
const ONE_START = 1;
const PLAYER_NAME = 'bob';
const PLAYER_NAME2 = 'steve';
const PLAYER_NAME3 = 'james';
const PLAYER_NAME4 = 'Olympus';
const NON_EXISTENT_QUIZ_ID = 27381724817;
const VALID_QUESTION_BODY2 = {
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

const VALID_QUESTION_BODY = {
  question: 'Which planet is known as the Red Planet?',
  timeLimit: 15,
  points: 4,
  thumbnailUrl: 'http://example.com/mars.jpg',
  answerOptions: [{ answer: 'Mars', correct: true }, { answer: 'Jupiter', correct: false }]
};

// states
const END = 'END';
const QUESTION_OPEN = 'QUESTION_OPEN';
const FINAL_RESULTS = 'FINAL_RESULTS';
const LOBBY = 'LOBBY';

// Test suite for the reqQuizGameInfo function
describe('Tests for reqQuizGameInfo', () => {
  // Define state variables to be used across tests
  let firstUserSession: string, firstQuiz1: number, firstQuiz2: number;
  let firstActiveGame: number, firstActiveGame2: number, firstActiveGame3: number;
  let secondActiveGame: number, quiz1Question1: number, quiz2Question1: number, quiz2Question2: number, noQuizSession: string;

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
    res = reqQuizQuestionCreate(firstUserSession, firstQuiz1, VALID_QUESTION_BODY);
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    quiz1Question1 = (res.body as QuestionIdReturn).questionId;

    // Define states for first quiz
    // update the states of each active game to various states
    res = reqGameStart(firstUserSession, firstQuiz1, { autoStartNum: ONE_START });
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    firstActiveGame = (res.body as GameIdReturn).gameId;
    reqQuizGameStateUpdate(firstUserSession, firstQuiz1, firstActiveGame, 'SKIP_COUNTDOWN');
    reqPlayerJoin(firstActiveGame, PLAYER_NAME);

    res = reqGameStart(firstUserSession, firstQuiz1, { autoStartNum: ONE_START });
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    firstActiveGame2 = (res.body as GameIdReturn).gameId;
    reqPlayerJoin(firstActiveGame2, PLAYER_NAME4);
    reqPlayerJoin(firstActiveGame2, PLAYER_NAME2);
    reqPlayerJoin(firstActiveGame2, PLAYER_NAME3);
    reqQuizGameStateUpdate(firstUserSession, firstQuiz1, firstActiveGame2, 'GO_TO_FINAL_RESULTS');

    res = reqGameStart(firstUserSession, firstQuiz1, { autoStartNum: ONE_START });
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    reqPlayerJoin(firstActiveGame, PLAYER_NAME3);
    firstActiveGame3 = (res.body as GameIdReturn).gameId;
    reqQuizGameStateUpdate(firstUserSession, firstQuiz1, firstActiveGame3, 'GO_TO_ANSWER');

    // Create a second quiz for the primary user
    res = reqQuizCreate(
      firstUserSession,
      QUIZ_NAME2,
      VALID_DESCRIPTION
    );
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    firstQuiz2 = (res.body as QuizIdReturn).quizId;

    res = reqQuizQuestionCreate(firstUserSession, firstQuiz2, VALID_QUESTION_BODY);
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    quiz2Question1 = (res.body as QuestionIdReturn).questionId;

    res = reqQuizQuestionCreate(firstUserSession, firstQuiz2, VALID_QUESTION_BODY2);
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    quiz2Question2 = (res.body as QuestionIdReturn).questionId;

    res = reqGameStart(firstUserSession, firstQuiz2, { autoStartNum: ONE_START });
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    secondActiveGame = (res.body as GameIdReturn).gameId;
    reqQuizGameStateUpdate(firstUserSession, firstQuiz2, secondActiveGame, 'END');

    res = reqAuthRegister(
      ANOTHER_VALID_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    );
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    noQuizSession = (res.body as AuthSuccess).session;

    // At this point:
    // firstUserSession has two quizzes: firstQuiz1 and firstQuiz2
    // firstQuiz1 has 3 active games
    // firstQuiz2 has 1 inactive game
  });

  // Grouping for successful list retrieval scenarios
  describe('Success tests', () => {
    // Checks that the game info is properly returned
    test('check that the correct information is returned', () => {
      const res = reqQuizGameInfo(firstUserSession, firstQuiz1, firstActiveGame);
      expect(res.statusCode).toBe(HTTP_STATUS.OK);
      console.log((res.body as GameStatusReturn).metadata.questions[0].answerOptions);
      expect(res.body as GameStatusReturn).toStrictEqual({
        state: LOBBY,
        atQuestion: 0,
        players: [PLAYER_NAME],
        metadata: {
          quizId: firstQuiz1,
          name: QUIZ_NAME,
          timeCreated: expect.any(Number),
          timeLastEdited: expect.any(Number),
          description: VALID_DESCRIPTION,
          numQuestions: 1,
          questions: [{
            questionId: quiz1Question1,
            question: VALID_QUESTION_BODY.question,
            timeLimit: VALID_QUESTION_BODY.timeLimit,
            thumbnailUrl: VALID_QUESTION_BODY.thumbnailUrl,
            points: VALID_QUESTION_BODY.points,
            answerOptions: [{
              answerId: expect.any(Number),
              answer: 'Mars',
              colour: expect.any(String),
              correct: true
            }, {
              answerId: expect.any(Number),
              answer: 'Jupiter',
              colour: expect.any(String),
              correct: false
            }],
          }],
          timeLimit: 15,
          thumbnailUrl: expect.any(String),
        },
      });
    });

    // Check another quiz owned by the same user is returned properly.
    test('Check that the names of the players in the players field are correctly sorted', () => {
      const res = reqQuizGameInfo(firstUserSession, firstQuiz2, firstActiveGame);
      expect(res.statusCode).toBe(HTTP_STATUS.OK);
      expect(res.body as GameStatusReturn).toStrictEqual({
        state: LOBBY,
        atQuestion: 0,
        players: [PLAYER_NAME3, PLAYER_NAME4, PLAYER_NAME2],
        metadata: {
          quizId: firstQuiz1,
          name: QUIZ_NAME,
          timeCreated: expect.any(Number),
          timeLastEdited: expect.any(Number),
          description: VALID_DESCRIPTION,
          numQuestions: 1,
          questions: [{
            questionId: quiz1Question1,
            question: VALID_QUESTION_BODY.question,
            timeLimit: VALID_QUESTION_BODY.timeLimit,
            thumbnailUrl: VALID_QUESTION_BODY.thumbnailUrl,
            points: VALID_QUESTION_BODY.points,
            answerOptions: [{
              answerId: expect.any(Number),
              answer: 'Mars',
              colour: expect.any(String),
              correct: true
            }, {
              answerId: expect.any(Number),
              answer: 'Jupiter',
              colour: expect.any(String),
              correct: false
            }],
          }],
          timeLimit: 15,
          thumbnailUrl: expect.any(String),
        },
      });
    });

    // Tests the case where a quiz has multiple questions
    test('Quiz has multiple questions and it is listed in the right order', () => {
      const res = reqQuizGameInfo(firstUserSession, firstQuiz2, secondActiveGame);
      expect(res.statusCode).toBe(HTTP_STATUS.OK);
      expect(res.body as GameStatusReturn).toStrictEqual({
        state: END,
        atQuestion: 0,
        players: [PLAYER_NAME3, PLAYER_NAME4, PLAYER_NAME2],
        metadata: {
          quizId: firstQuiz2,
          name: QUIZ_NAME2,
          timeCreated: expect.any(Number),
          timeLastEdited: expect.any(Number),
          description: VALID_DESCRIPTION,
          numQuestions: 2,
          questions: [{
            questionId: quiz2Question2,
            question: VALID_QUESTION_BODY2.question,
            timeLimit: VALID_QUESTION_BODY2.timeLimit,
            thumbnailUrl: VALID_QUESTION_BODY2.thumbnailUrl,
            points: VALID_QUESTION_BODY2.points,
            answerOptions: [{
              answerId: expect.any(Number),
              answer: 'Mars',
              colour: expect.any(String),
              correct: true
            }, {
              answerId: expect.any(Number),
              answer: 'Jupiter',
              colour: expect.any(String),
              correct: false
            }]
          }, {
            questionId: quiz2Question1,
            question: VALID_QUESTION_BODY.question,
            timeLimit: VALID_QUESTION_BODY.timeLimit,
            thumbnailUrl: VALID_QUESTION_BODY.thumbnailUrl,
            points: VALID_QUESTION_BODY.points,
            answerOptions: [{
              answerId: expect.any(Number),
              answer: 'Sydney',
              colour: expect.any(String),
              correct: false
            }, {
              answerId: expect.any(Number),
              answer: 'Melbourne',
              colour: expect.any(String),
              correct: false
            }, {
              answerId: expect.any(Number),
              answer: 'Canberra',
              colour: expect.any(String),
              correct: true
            }],
          }],
          timeLimit: VALID_QUESTION_BODY2.timeLimit + VALID_QUESTION_BODY.timeLimit,
          thumbnailUrl: expect.any(String),
        },
      });
    });

    // Checks that calling reqQuizGameInfo doesn't modify the data
    test('The objects are not modified after calling reqQuizGameInfo', () => {
      const initialList = reqQuizGameInfo(firstUserSession, firstQuiz1, firstActiveGame);
      expect(initialList.statusCode).toBe(HTTP_STATUS.OK);

      // Call the function again and verify the data hasn't changed
      const secondList = reqQuizGameInfo(firstUserSession, firstQuiz1, firstActiveGame);
      expect(secondList.statusCode).toBe(HTTP_STATUS.OK);
      expect(secondList).toStrictEqual(initialList);
    });
  });

  // Grouping for failure scenarios
  describe('Failure tests', () => {
    // check that an error is returned if the userId cannot be found
    test('Invalid user ID', () => {
      // Use a non-existent user ID and expect an UNAUTHORISED error
      const res = reqQuizGameInfo(NON_EXISTENT_USER_ID, firstQuiz2, firstActiveGame);
      expect(res.statusCode).toBe(HTTP_STATUS.UNAUTHORISED);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String)
      });
    });

    // the gameId does not belong to this quiz
    test('gameId does not belong to this quiz', () => {
      const res = reqQuizGameInfo(firstUserSession, firstQuiz2, firstActiveGame2);
      expect(res.statusCode).toBe(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_GAME_ID,
        message: expect.any(String)
      });
    });

    // the quiz Id doesn't exist
    test('quizId does not exist', () => {
      const res = reqQuizGameInfo(firstUserSession, NON_EXISTENT_QUIZ_ID, firstActiveGame);
      expect(res.statusCode).toBe(HTTP_STATUS.FORBIDDEN);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_QUIZ_ID,
        message: expect.any(String)
      });
    });

    // the quiz Id doesn't belong to this user
    test('quizId does not belong to the user', () => {
      const res = reqQuizGameInfo(noQuizSession, firstQuiz1, firstActiveGame2);
      expect(res.statusCode).toBe(HTTP_STATUS.FORBIDDEN);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_QUIZ_ID,
        message: expect.any(String)
      });
    });
  });
});
