import { reqClear, reqAuthRegister, reqQuizCreate, reqQuizQuestionCreate, reqQuizGameStart, reqQuizGameStateUpdate, reqPlayerJoin, reqPlayerSubmitAnswer, reqQuizInfo } from './wrappers';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';
import { QuizInfo } from '../interfaces';

// Test data variables
const USER_ONE = {
  email: 'john.doe@email.com',
  password: 'iMaPassword1',
  nameFirst: 'John',
  nameLast: 'Doe',
};

// Quiz data
const QUIZ_ONE = {
  name: 'Test Quiz',
  description: 'A quiz for testing player answer submission',
};

// Valid question body for creating quiz questions
const QUESTION_ONE = {
  question: 'What is 2 + 2?',
  timeLimit: 10,
  points: 5,
  answerOptions: [
    { answer: '4', correct: true },
    { answer: '3', correct: false },
    { answer: '5', correct: false }
  ],
  thumbnailUrl: 'http://example.com/image.jpg'
};

const QUESTION_TWO = {
  question: 'What is 3 + 3?',
  timeLimit: 10,
  points: 5,
  answerOptions: [
    { answer: '6', correct: true },
    { answer: '5', correct: false },
    { answer: '7', correct: false }
  ],
  thumbnailUrl: 'http://example.com/image2.jpg'
};

// Player data
const PLAYER_ONE_NAME = 'Alice';
const PLAYER_TWO_NAME = 'Bob';

// Game actions
const ACTION_NEXT_QUESTION = 'NEXT_QUESTION';
const ACTION_SKIP_COUNTDOWN = 'SKIP_COUNTDOWN';
const ACTION_GO_TO_ANSWER = 'GO_TO_ANSWER';
const ACTION_END = 'END';

// Invalid IDs
const INVALID_PLAYER_ID = 999999;
const INVALID_QUESTION_POSITION = 999;

// Test cases for playerSubmitAnswer function
describe('PUT /v1/player/{playerid}/question/{questionposition}/answer - playerSubmitAnswer', () => {
  beforeEach(() => {
    reqClear();
  });

  // Input Validation Tests
  describe('Input Validation Tests', () => {
    let sessionOne: string;
    let quizIdOne: number;
    let gameIdOne: number;
    let playerIdOne: number;
    let question1AnswerIds: number[];

    beforeEach(() => {
      // Register user and create quiz with questions
      const registrationResult = reqAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      );
      sessionOne = (registrationResult.body as { session: string }).session;

      const quizResult = reqQuizCreate(sessionOne, QUIZ_ONE.name, QUIZ_ONE.description);
      quizIdOne = (quizResult.body as { quizId: number }).quizId;

      // Add questions to the quiz (need 2 questions to test answering wrong question)
      reqQuizQuestionCreate(sessionOne, quizIdOne, QUESTION_ONE);
      reqQuizQuestionCreate(sessionOne, quizIdOne, QUESTION_TWO);

      // Get quiz info to retrieve actual answer IDs
      const quizInfo = reqQuizInfo(sessionOne, quizIdOne);
      const questions = (quizInfo.body as QuizInfo).questions;
      // Sort answer IDs lexicographically by answer text for deterministic testing
      question1AnswerIds = questions[0].answerOptions
        .sort((a, b) => a.answer.localeCompare(b.answer))
        .map(a => a.answerId);

      // Start a game
      const gameResult = reqQuizGameStart(sessionOne, quizIdOne, { autoStartNum: 0 });
      gameIdOne = (gameResult.body as { gameId: number }).gameId;

      // Player joins the game
      const playerResult = reqPlayerJoin(gameIdOne, PLAYER_ONE_NAME);
      playerIdOne = (playerResult.body as { playerId: number }).playerId;

      // Move game to QUESTION_OPEN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);
    });

    // Fails with a 400 BAD REQUEST (INVALID_PLAYER_ID) error if player ID does not exist
    test('Returns 400 for invalid player ID', () => {
      const result = reqPlayerSubmitAnswer(INVALID_PLAYER_ID, 1, [question1AnswerIds[0]]);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(result.body).toHaveProperty('error');
      expect((result.body as { error: string }).error).toStrictEqual(ERROR_TYPES.INVALID_PLAYER_ID);
    });

    // Fails with a 400 BAD REQUEST (INVALID_POSITION) error if question position is not valid
    test('Returns 400 for invalid question position', () => {
      const result = reqPlayerSubmitAnswer(playerIdOne, INVALID_QUESTION_POSITION, [question1AnswerIds[0]]);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(result.body).toHaveProperty('error');
      expect((result.body as { error: string }).error).toStrictEqual(ERROR_TYPES.INVALID_POSITION);
    });

    // Fails with a 400 BAD REQUEST (INVALID_POSITION) error if game is not on the specified question
    test('Returns 400 when game is not on the specified question', () => {
      const result = reqPlayerSubmitAnswer(playerIdOne, 2, [question1AnswerIds[0]]);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(result.body).toHaveProperty('error');
      expect((result.body as { error: string }).error).toStrictEqual(ERROR_TYPES.INVALID_POSITION);
    });

    // Fails with a 400 BAD REQUEST (INVALID_ANSWER_IDS) error if answer IDs are not valid
    test('Returns 400 for invalid answer IDs', () => {
      const result = reqPlayerSubmitAnswer(playerIdOne, 1, [999999]);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(result.body).toHaveProperty('error');
      expect((result.body as { error: string }).error).toStrictEqual(ERROR_TYPES.INVALID_ANSWER_IDS);
    });

    // Fails with a 400 BAD REQUEST (INVALID_ANSWER_IDS) error if there are duplicate answer IDs
    test('Returns 400 for duplicate answer IDs', () => {
      const result = reqPlayerSubmitAnswer(playerIdOne, 1, [question1AnswerIds[0], question1AnswerIds[0]]);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(result.body).toHaveProperty('error');
      expect((result.body as { error: string }).error).toStrictEqual(ERROR_TYPES.INVALID_ANSWER_IDS);
    });

    // Fails with a 400 BAD REQUEST (INVALID_ANSWER_IDS) error if less than 1 answer ID was submitted
    test('Returns 400 for empty answer IDs array', () => {
      const result = reqPlayerSubmitAnswer(playerIdOne, 1, []);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(result.body).toHaveProperty('error');
      expect((result.body as { error: string }).error).toStrictEqual(ERROR_TYPES.INVALID_ANSWER_IDS);
    });
  });

  // Game State Tests
  describe('Game State Tests (INCOMPATIBLE_GAME_STATE)', () => {
    let sessionOne: string;
    let quizIdOne: number;
    let gameIdOne: number;
    let playerIdOne: number;
    let question1AnswerIds: number[];

    beforeEach(() => {
      // Register user and create quiz with questions
      const registrationResult = reqAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      );
      sessionOne = (registrationResult.body as { session: string }).session;

      const quizResult = reqQuizCreate(sessionOne, QUIZ_ONE.name, QUIZ_ONE.description);
      quizIdOne = (quizResult.body as { quizId: number }).quizId;

      // Add questions to the quiz
      reqQuizQuestionCreate(sessionOne, quizIdOne, QUESTION_ONE);

      // Get quiz info to retrieve actual answer IDs
      const quizInfo = reqQuizInfo(sessionOne, quizIdOne);
      const questions = (quizInfo.body as QuizInfo).questions;
      question1AnswerIds = questions[0].answerOptions
        .sort((a, b) => a.answer.localeCompare(b.answer))
        .map(a => a.answerId);

      // Start a game
      const gameResult = reqQuizGameStart(sessionOne, quizIdOne, { autoStartNum: 0 });
      gameIdOne = (gameResult.body as { gameId: number }).gameId;

      // Player joins the game
      const playerResult = reqPlayerJoin(gameIdOne, PLAYER_ONE_NAME);
      playerIdOne = (playerResult.body as { playerId: number }).playerId;
    });

    // Fails if game is in LOBBY state
    test('Returns 400 when game is in LOBBY state', () => {
      const result = reqPlayerSubmitAnswer(playerIdOne, 1, [question1AnswerIds[0]]);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(result.body).toHaveProperty('error');
      expect((result.body as { error: string }).error).toStrictEqual(ERROR_TYPES.INCOMPATIBLE_GAME_STATE);
    });

    // Fails if game is in QUESTION_COUNTDOWN state
    test('Returns 400 when game is in QUESTION_COUNTDOWN state', () => {
      // Move to QUESTION_COUNTDOWN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);

      const result = reqPlayerSubmitAnswer(playerIdOne, 1, [question1AnswerIds[0]]);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(result.body).toHaveProperty('error');
      expect((result.body as { error: string }).error).toStrictEqual(ERROR_TYPES.INCOMPATIBLE_GAME_STATE);
    });

    // Fails if game is in QUESTION_CLOSE state
    test('Returns 400 when game is in QUESTION_CLOSE state', () => {
      // Move to QUESTION_OPEN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);

      // Move to QUESTION_CLOSE by going to ANSWER_SHOW
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER);

      const result = reqPlayerSubmitAnswer(playerIdOne, 1, [question1AnswerIds[0]]);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(result.body).toHaveProperty('error');
      expect((result.body as { error: string }).error).toStrictEqual(ERROR_TYPES.INCOMPATIBLE_GAME_STATE);
    });

    // Fails if game is in END state
    test('Returns 400 when game is in END state', () => {
      // Move to END
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_END);

      const result = reqPlayerSubmitAnswer(playerIdOne, 1, [question1AnswerIds[0]]);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(result.body).toHaveProperty('error');
      expect((result.body as { error: string }).error).toStrictEqual(ERROR_TYPES.INCOMPATIBLE_GAME_STATE);
    });
  });

  // Success Path Tests
  describe('Success Path Tests', () => {
    let sessionOne: string;
    let quizIdOne: number;
    let gameIdOne: number;
    let playerIdOne: number;
    let playerIdTwo: number;
    let question1AnswerIds: number[];
    let question2AnswerIds: number[];

    beforeEach(() => {
      // Register user and create quiz with questions
      const registrationResult = reqAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      );
      sessionOne = (registrationResult.body as { session: string }).session;

      const quizResult = reqQuizCreate(sessionOne, QUIZ_ONE.name, QUIZ_ONE.description);
      quizIdOne = (quizResult.body as { quizId: number }).quizId;

      // Add questions to the quiz
      reqQuizQuestionCreate(sessionOne, quizIdOne, QUESTION_ONE);
      reqQuizQuestionCreate(sessionOne, quizIdOne, QUESTION_TWO);

      // Get quiz info to retrieve actual answer IDs
      const quizInfo = reqQuizInfo(sessionOne, quizIdOne);
      const questions = (quizInfo.body as QuizInfo).questions;
      // Sort answer IDs lexicographically by answer text for deterministic testing
      question1AnswerIds = questions[0].answerOptions
        .sort((a, b) => a.answer.localeCompare(b.answer))
        .map(a => a.answerId);
      question2AnswerIds = questions[1].answerOptions
        .sort((a, b) => a.answer.localeCompare(b.answer))
        .map(a => a.answerId);

      // Start a game
      const gameResult = reqQuizGameStart(sessionOne, quizIdOne, { autoStartNum: 0 });
      gameIdOne = (gameResult.body as { gameId: number }).gameId;

      // Players join the game
      const playerResult1 = reqPlayerJoin(gameIdOne, PLAYER_ONE_NAME);
      playerIdOne = (playerResult1.body as { playerId: number }).playerId;

      const playerResult2 = reqPlayerJoin(gameIdOne, PLAYER_TWO_NAME);
      playerIdTwo = (playerResult2.body as { playerId: number }).playerId;

      // Move game to QUESTION_OPEN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);
    });

    // Successfully submits a single answer
    test('Successfully submits a single correct answer', () => {
      const result = reqPlayerSubmitAnswer(playerIdOne, 1, [question1AnswerIds[0]]);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(result.body).toStrictEqual({});
    });

    // Successfully submits multiple answers
    test('Successfully submits multiple answers', () => {
      const result = reqPlayerSubmitAnswer(playerIdOne, 1, [question1AnswerIds[0], question1AnswerIds[1]]);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(result.body).toStrictEqual({});
    });

    // Successfully resubmits an answer
    test('Successfully resubmits an answer', () => {
      // First submission
      const result1 = reqPlayerSubmitAnswer(playerIdOne, 1, [question1AnswerIds[1]]);
      expect(result1.statusCode).toStrictEqual(HTTP_STATUS.OK);

      // Resubmission
      const result2 = reqPlayerSubmitAnswer(playerIdOne, 1, [question1AnswerIds[0]]);
      expect(result2.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(result2.body).toStrictEqual({});
    });

    // Multiple players can submit answers independently
    test('Multiple players can submit answers independently', () => {
      const result1 = reqPlayerSubmitAnswer(playerIdOne, 1, [question1AnswerIds[0]]);
      expect(result1.statusCode).toStrictEqual(HTTP_STATUS.OK);

      const result2 = reqPlayerSubmitAnswer(playerIdTwo, 1, [question1AnswerIds[1]]);
      expect(result2.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(result2.body).toStrictEqual({});
    });

    // Successfully submits answer for second question
    test('Successfully submits answer for second question after progressing', () => {
      // Submit answer for first question
      reqPlayerSubmitAnswer(playerIdOne, 1, [question1AnswerIds[0]]);

      // Progress to second question
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER);
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);

      // Submit answer for second question
      const result = reqPlayerSubmitAnswer(playerIdOne, 2, [question2AnswerIds[0]]);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(result.body).toStrictEqual({});
    });

    // Successfully submits answer with all three answer options
    test('Successfully submits answer with all answer options', () => {
      const result = reqPlayerSubmitAnswer(playerIdOne, 1, question1AnswerIds);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(result.body).toStrictEqual({});
    });
  });
});
