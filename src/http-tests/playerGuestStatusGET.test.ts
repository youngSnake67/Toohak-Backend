import {
  reqClear,
  reqAuthRegister,
  reqQuizCreate,
  reqQuizQuestionCreate,
  reqQuizGameStart,
  reqPlayerJoin,
  reqQuizGameStateUpdate,
  reqPlayerInfo
} from './wrappers';

import { AuthSuccess, QuizIdReturn, GameIdReturn, PlayerStatusReturn, ErrorObject } from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

// Test data
// Test Data
const VALID_EMAIL = 'wewin.iwe@email.com';
const VALID_PASSWORD = 'Password123badpassword!';
const VALID_NAME_FIRST = 'Tony';
const VALID_NAME_LAST = 'Stark';

const QUIZ_ONE = {
  name: 'Marvel Quiz',
  description: 'Test your Marvel knowledge!',
};

const QUESTION_ONE = {
  question: 'Does Tony have a heart?',
  timeLimit: 10,
  points: 5,
  answerOptions: [
    { answer: 'Yes', correct: true },
    { answer: 'No', correct: false },
  ],
  thumbnailUrl: 'http://example.com/image.png'
};

const BAD_PLAYER_ID = -6767;

describe('GET /v1/player/{playerid}', () => {
  let session: string;
  let quizId: number;
  let gameId: number;
  let playerId: number;

  beforeEach(() => {
    reqClear();

    // Register a user
    const reg = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);
    session = (reg.body as AuthSuccess).session;

    // Create quiz
    const quiz = reqQuizCreate(session, QUIZ_ONE.name, QUIZ_ONE.description);
    quizId = (quiz.body as QuizIdReturn).quizId;

    // Add a question
    reqQuizQuestionCreate(session, quizId, QUESTION_ONE);

    // Start quiz in the LOBBY
    const game = reqQuizGameStart(session, quizId, { autoStartNum: 0 });
    gameId = (game.body as GameIdReturn).gameId;

    // Join a player
    const player = reqPlayerJoin(gameId, 'GuestPlayer');
    playerId = (player.body as { playerId: number }).playerId;
  });

  // SUCCESS CASES
  describe('Success Case Tests', () => {
    test('Correct state for valid player in LOBBY', () => {
    // get info using playerid
      const res = reqPlayerInfo(playerId);

      // expect it to be fine
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);

      const body = res.body as PlayerStatusReturn;

      expect(body.state).toStrictEqual('LOBBY');

      // Must have at least 1 to start
      expect(body.numQuestions).toStrictEqual(1);

      // LOBBY has no current question
      expect(body.atQuestion).toStrictEqual(0);
    });

    test('Returns correct state after moving to NEXT_QUESTION', () => {
      // move onto next question
      reqQuizGameStateUpdate(session, quizId, gameId, 'NEXT_QUESTION');

      const res = reqPlayerInfo(playerId);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);

      const body = res.body as PlayerStatusReturn;

      // first step before opening question
      expect(body.state).toStrictEqual('QUESTION_COUNTDOWN');
      expect(body.numQuestions).toStrictEqual(1);

      // we are now at first question
      expect(body.atQuestion).toStrictEqual(1);
    });

    test('Correct state after finishing game', () => {
      // go to results
      reqQuizGameStateUpdate(session, quizId, gameId, 'GO_TO_FINAL_RESULTS');

      // get status of player at this moment
      const res = reqPlayerInfo(playerId);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);

      const body = res.body as PlayerStatusReturn;

      // at the final results state
      expect(body.state).toStrictEqual('FINAL_RESULTS');
      expect(body.numQuestions).toStrictEqual(1);
      // no active question in FINAL_RESULTS
      expect(body.atQuestion).toStrictEqual(0);
    });
  });

  describe('Error Case Tests', () => {
    // ERROR CASES
    test('INVALID_PLAYER_ID when player does not exits', () => {
      const res = reqPlayerInfo(BAD_PLAYER_ID);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);

      const body = res.body as ErrorObject;
      expect(body.error).toStrictEqual(ERROR_TYPES.INVALID_PLAYER_ID);
      expect(body.message).toBeDefined();
    });
  });
});
