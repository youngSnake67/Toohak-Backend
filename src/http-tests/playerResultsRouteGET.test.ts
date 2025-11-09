import {
  reqClear,
  reqAuthRegister,
  reqAuthLogin,
  reqQuizCreate,
  reqQuizInfo,
  reqQuizQuestionCreate,
  reqQuizGameStart,
  reqPlayerJoin,
  reqQuizGameStateUpdate,
  reqPlayerSubmitAnswer,
  reqPlayerResults
} from './wrappers';
import {
  AuthSuccess,
  QuizIdReturn,
  GameIdReturn,
  PlayerIdReturn,
  ErrorObject,
  QuizInfo,
  FinalResults,
} from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES, GAME_ACTIONS } from '../constants';

// Main user variables
const USER_EMAIL = 'z5476687@unsw.edu.au';
const USER_PASSWORD = 'Iamkimchhoeu123';
const NAME_FIRST = 'Kim';
const NAME_LAST = 'Chhoeu';

// Test specific variables
const PLAYER_NAME_1 = 'Kim';
const PLAYER_NAME_2 = 'Chi';
const PLAYER_NAME_3 = 'Isyummy';
const VALID_QUIZ_NAME = 'Quiz name';
const VALID_QUIZ_DESC = 'Quiz description';
const VALID_QUESTION_BODY = {
  question: 'What is capital of Australia?',
  timeLimit: 5,
  points: 10,
  thumbnailUrl: 'http://google.com/meowWOW/image/path.jpg',
  answerOptions: [
    { answer: 'Sydney', correct: false },
    { answer: 'Canberra', correct: true },
    { answer: 'Melbourne', correct: false },
  ],
};
const INVALID_PLAYER_ID = -1;

describe('Success test cases', () => {
  // Define universal variables
  let session: string;
  let quizId: number;
  let gameId: number;
  let correctAnswerId: number;
  let playerId1: number;

  beforeEach(() => {
    // Clear application state
    reqClear();

    // Register an admin user person thing
    const adminRes = reqAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    session = (adminRes.body as AuthSuccess).session;

    // Create a quiz
    const quizRes = reqQuizCreate(session, VALID_QUIZ_NAME, VALID_QUIZ_DESC);
    quizId = (quizRes.body as QuizIdReturn).quizId;

    // Create a question
    reqQuizQuestionCreate(session, quizId, VALID_QUESTION_BODY);
    const quizInfo = reqQuizInfo(session, quizId).body as QuizInfo;

    // Find id of the correct answer
    correctAnswerId = quizInfo.questions[0].answerOptions.find(a => a.correct)!.answerId;

    // Start game
    const gameRes = reqQuizGameStart(session, quizId, { autoStartNum: 3 });
    gameId = (gameRes.body as GameIdReturn).gameId;

    // Join in player one
    const player1Res = reqPlayerJoin(gameId, PLAYER_NAME_1);
    playerId1 = (player1Res.body as PlayerIdReturn).playerId;
  });

  test('Successfully returns correct final results for a multi-player game', () => {
    // Join in player 2
    const player2Res = reqPlayerJoin(gameId, PLAYER_NAME_2);
    const player2Id = (player2Res.body as PlayerIdReturn).playerId;

    // Player 3 joins which autostarts the game
    reqPlayerJoin(gameId, PLAYER_NAME_3);

    // Change game state to QUESTION_OPEN so player can answer
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.NEXT_QUESTION);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.SKIP_COUNTDOWN);

    // Player 1 answers correctly
    reqPlayerSubmitAnswer(playerId1, 1, [correctAnswerId]);

    // Player 2 answers correctly
    reqPlayerSubmitAnswer(player2Id, 1, [correctAnswerId]);

    // Player 3 doesn't answer

    // Move game all the way to the end
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.GO_TO_ANSWER);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.GO_TO_FINAL_RESULTS);

    // Call main function
    const res = reqPlayerResults(playerId1);
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);

    const resultsBody = res.body as FinalResults;
    expect(resultsBody.usersRankedByScore).toStrictEqual([
      { playerName: PLAYER_NAME_1, score: 10 },
      { playerName: PLAYER_NAME_2, score: 5 },
      { playerName: PLAYER_NAME_3, score: 0 },
    ]);

    expect(resultsBody.questionResults.length).toStrictEqual(1);

    // Lexicographically sorted
    // 67% correct rate
    const qResult = resultsBody.questionResults[0];
    expect(qResult.playersCorrect).toStrictEqual([PLAYER_NAME_2, PLAYER_NAME_1].sort());
    expect(qResult.percentCorrect).toStrictEqual(67);
  });

  test('Successfully returns correct results when no one answers correctly', () => {
    // Player 2 joins
    const player2Res = reqPlayerJoin(gameId, PLAYER_NAME_2);
    const player2Id = (player2Res.body as PlayerIdReturn).playerId;

    // Auto start game
    reqPlayerJoin(gameId, PLAYER_NAME_3);

    // Player 2 answers incorrectly, player one doesn't answer at all
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.SKIP_COUNTDOWN);
    const incorrectAnswerId = (reqQuizInfo(session, quizId).body as QuizInfo).questions[0].answerOptions.find(a => !a.correct)!.answerId;
    reqPlayerSubmitAnswer(player2Id, 1, [incorrectAnswerId]);

    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.GO_TO_ANSWER);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.GO_TO_FINAL_RESULTS);

    // Main function call
    const res = reqPlayerResults(playerId1);
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
    const resultsBody = res.body as FinalResults;

    // All players should have score of 0
    expect(resultsBody.usersRankedByScore.length).toStrictEqual(3);
    expect(resultsBody.usersRankedByScore).toContainEqual({ playerName: PLAYER_NAME_1, score: 0 });
    expect(resultsBody.usersRankedByScore).toContainEqual({ playerName: PLAYER_NAME_2, score: 0 });
    expect(resultsBody.usersRankedByScore).toContainEqual({ playerName: PLAYER_NAME_3, score: 0 });

    const qResult = resultsBody.questionResults[0];
    expect(qResult.playersCorrect).toStrictEqual([]);
    expect(qResult.percentCorrect).toStrictEqual(0);
  });
});

describe('Error test cases', () => {
  // Define universal variable
  let playerId1: number;

  beforeEach(() => {
    // Clear application state
    reqClear();

    // Register user admin
    const adminRes = reqAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    const session = (adminRes.body as AuthSuccess).session;

    // Create quiz
    const quizRes = reqQuizCreate(session, VALID_QUIZ_NAME, VALID_QUIZ_DESC);
    const quizId = (quizRes.body as QuizIdReturn).quizId;

    // Create question
    reqQuizQuestionCreate(session, quizId, VALID_QUESTION_BODY);

    // Start a game
    const gameRes = reqQuizGameStart(session, quizId, { autoStartNum: 1 });
    const gameId = (gameRes.body as GameIdReturn).gameId;

    // Join player one in
    const player1Res = reqPlayerJoin(gameId, PLAYER_NAME_1);
    playerId1 = (player1Res.body as PlayerIdReturn).playerId;
  });

  test('Fails due to invalid player ID', () => {
    const res = reqPlayerResults(INVALID_PLAYER_ID);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INVALID_PLAYER_ID,
      message: expect.any(String),
    });
  });

  test('Fails because game is in LOBBY state', () => {
    const res = reqPlayerResults(playerId1);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INCOMPATIBLE_GAME_STATE,
      message: expect.any(String),
    });
  });

  test('Fails because game is in ANSWER_SHOW state', () => {
    const session = (reqAuthLogin(USER_EMAIL, USER_PASSWORD).body as AuthSuccess).session;

    // game id and quiz id start at 1
    const gameId = 1;
    const quizId = 1;

    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.NEXT_QUESTION);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.SKIP_COUNTDOWN);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.GO_TO_ANSWER);

    const res = reqPlayerResults(playerId1);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INCOMPATIBLE_GAME_STATE,
      message: expect.any(String),
    });
  });
});
