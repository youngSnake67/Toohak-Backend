import { 
  reqQuizCreate, 
  reqAuthRegister, 
  reqClear, 
  reqQuizQuestionCreate, 
  reqPlayerJoin, 
  reqQuizGameStart, 
  reqQuizGameStateUpdate, 
  reqQuizGameInfo,
  reqQuizThumbnailUpdate
} from './wrappers';
import { AuthSuccess, GameIdReturn, GameStatusReturn, QuestionIdReturn, QuizIdReturn } from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES, GAME_ACTIONS, GAME_STATES } from '../constants';

// Test constants
const VALID_EMAIL = 'funky.email@gmail.com';
const ANOTHER_VALID_EMAIL = 'valid.email@gmail.com';
const VALID_PASSWORD = 'averyvalidpassword3';
const VALID_USER_NAME = 'Yuva';
const VALID_USER_LAST_NAME = 'Nagia';

const QUIZ_NAME = 'Yuva quiz';
const QUIZ_NAME2 = 'Yuva quiz2';
const VALID_DESCRIPTION = 'a very nice description';

const NON_EXISTENT_USER_ID = 'ajhsbdkashdkasdfsndjf';

const PLAYER_NAME = 'bob';
const PLAYER_NAME2 = 'steve';
const PLAYER_NAME3 = 'james';
const PLAYER_NAME4 = 'Olympus';
const NON_EXISTENT_QUIZ_ID = 27381724817;
const VALID_QUESTION_BODY = {
  question: 'Which planet is known as the Red Planet?',
  timeLimit: 15,
  points: 4,
  thumbnailUrl: 'http://example.com/mars.jpg',
  answerOptions: [{ answer: 'Mars', correct: true }, { answer: 'Jupiter', correct: false }]
};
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
const QUIZ_THUMBNAIL = 'http://example.com/mars.jpg';

describe('Tests for GET /v1/admin/quiz/:quizid/game/:gameid', () => {
  // Define universal variables
  let firstUserSession: string
  let noQuizSession: string;

  let firstQuiz1: number
  let quiz1Question1: number

  let firstQuiz2: number;
  let quiz2Question1: number
  let quiz2Question2: number

  let firstActiveGame: number
  let secondActiveGame: number
  let firstActiveGame2: number;

  // Set up game state before each test
  beforeEach(() => {
    // Reset game application before each test
    reqClear();

    // Register primary admin user who will own quizzes
    let res = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_USER_NAME, VALID_USER_LAST_NAME);
    firstUserSession = (res.body as AuthSuccess).session;

    // Create first quiz for the admin user
    res = reqQuizCreate(firstUserSession, QUIZ_NAME, VALID_DESCRIPTION);
    firstQuiz1 = (res.body as QuizIdReturn).quizId;
    reqQuizThumbnailUpdate(firstUserSession, firstQuiz1, QUIZ_THUMBNAIL);

    // Create first question for first quiz
    res = reqQuizQuestionCreate(firstUserSession, firstQuiz1, VALID_QUESTION_BODY);
    quiz1Question1 = (res.body as QuestionIdReturn).questionId;

    // Start game and move game state forward
    res = reqQuizGameStart(firstUserSession, firstQuiz1, { autoStartNum: 1 });
    firstActiveGame = (res.body as GameIdReturn).gameId;
    reqQuizGameStateUpdate(firstUserSession, firstQuiz1, firstActiveGame, GAME_ACTIONS.SKIP_COUNTDOWN);

    // Player joins which auto starts the game
    reqPlayerJoin(firstActiveGame, PLAYER_NAME);

    // Start second game
    res = reqQuizGameStart(firstUserSession, firstQuiz1, { autoStartNum: 1 });
    firstActiveGame2 = (res.body as GameIdReturn).gameId;

    // Players join
    reqPlayerJoin(firstActiveGame2, PLAYER_NAME4);
    reqPlayerJoin(firstActiveGame2, PLAYER_NAME2);
    reqPlayerJoin(firstActiveGame2, PLAYER_NAME3);

    // Move game state forward
    reqQuizGameStateUpdate(firstUserSession, firstQuiz1, firstActiveGame2, GAME_ACTIONS.GO_TO_FINAL_RESULTS);

    // Create a second quiz for the primary user
    res = reqQuizCreate(firstUserSession, QUIZ_NAME2, VALID_DESCRIPTION);
    firstQuiz2 = (res.body as QuizIdReturn).quizId;

    // Create first question for second quiz
    res = reqQuizQuestionCreate(firstUserSession, firstQuiz2, VALID_QUESTION_BODY);
    quiz2Question1 = (res.body as QuestionIdReturn).questionId;

    // Create second question for second quiz
    res = reqQuizQuestionCreate(firstUserSession, firstQuiz2, VALID_QUESTION_BODY2);
    quiz2Question2 = (res.body as QuestionIdReturn).questionId;

    // Start second game
    res = reqQuizGameStart(firstUserSession, firstQuiz2, { autoStartNum: 1 });
    secondActiveGame = (res.body as GameIdReturn).gameId;

    // Players join
    reqPlayerJoin(secondActiveGame, PLAYER_NAME4);
    reqPlayerJoin(secondActiveGame, PLAYER_NAME2);
    reqPlayerJoin(secondActiveGame, PLAYER_NAME3);

    // End game
    reqQuizGameStateUpdate(firstUserSession, firstQuiz2, secondActiveGame, GAME_STATES.END);

    // Register another admin user
    res = reqAuthRegister(ANOTHER_VALID_EMAIL, VALID_PASSWORD, VALID_USER_NAME, VALID_USER_LAST_NAME);
    noQuizSession = (res.body as AuthSuccess).session;

    // In short, the game set up for each test:
    // firstUserSession has two quizzes - firstQuiz1 and firstQuiz2
    // firstQuiz1 has 3 active games
    // firstQuiz2 has 1 inactive game
  });

  describe('Success tests', () => {
    test('Check that the correct information is returned', () => {
      const res = reqQuizGameInfo(firstUserSession, firstQuiz1, firstActiveGame);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(res.body as GameStatusReturn).toStrictEqual({
        state: GAME_STATES.LOBBY,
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
          thumbnailUrl: QUIZ_THUMBNAIL,
        },
      });
    });

    test('Check that the names of the players in the players field are correctly sorted', () => {
      const res = reqQuizGameInfo(firstUserSession, firstQuiz1, firstActiveGame2);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(res.body as GameStatusReturn).toStrictEqual({
        state: GAME_STATES.FINAL_RESULTS,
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
          thumbnailUrl: QUIZ_THUMBNAIL,
        },
      });
    });

    test('Quiz has multiple questions and it is listed in the right order', () => {
      const res = reqQuizGameInfo(firstUserSession, firstQuiz2, secondActiveGame);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(res.body as GameStatusReturn).toStrictEqual({
        state: GAME_STATES.END,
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
            }]
          }, {
            questionId: quiz2Question1,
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
          timeLimit: VALID_QUESTION_BODY2.timeLimit + VALID_QUESTION_BODY.timeLimit,
          thumbnailUrl: ''
        },
      });
    });

    test('The objects are not modified after calling reqQuizGameInfo', () => {
      const initialList = reqQuizGameInfo(firstUserSession, firstQuiz1, firstActiveGame);
      expect(initialList.statusCode).toStrictEqual(HTTP_STATUS.OK);

      const secondList = reqQuizGameInfo(firstUserSession, firstQuiz1, firstActiveGame);
      expect(secondList.statusCode).toStrictEqual(HTTP_STATUS.OK);

      expect(secondList).toStrictEqual(initialList);
    });
  });

  describe('Error tests', () => {
    test('Invalid user ID', () => {
      const res = reqQuizGameInfo(NON_EXISTENT_USER_ID, firstQuiz2, firstActiveGame);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String)
      });
    });

    test('Game ID does not belong to this quiz', () => {
      const res = reqQuizGameInfo(firstUserSession, firstQuiz2, firstActiveGame2);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_GAME_ID,
        message: expect.any(String)
      });
    });

    test('Quiz ID does not exist', () => {
      const res = reqQuizGameInfo(firstUserSession, NON_EXISTENT_QUIZ_ID, firstActiveGame);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_QUIZ_ID,
        message: expect.any(String)
      });
    });

    test('Quiz ID does not belong to the user', () => {
      const res = reqQuizGameInfo(noQuizSession, firstQuiz1, firstActiveGame2);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_QUIZ_ID,
        message: expect.any(String)
      });
    });
  });
});
