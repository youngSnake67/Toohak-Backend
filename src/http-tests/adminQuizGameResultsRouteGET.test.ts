import {
  reqClear,
  reqAuthRegister,
  reqQuizCreate,
  reqQuizInfo,
  reqQuizQuestionCreate,
  reqQuizGameStart,
  reqPlayerJoin,
  reqQuizGameStateUpdate,
  reqPlayerSubmitAnswer,
  reqQuizGameResults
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
const USER_EMAIL_2 = 'z5476688@unsw.edu.au';
const NAME_FIRST_2 = 'Chi';
const NAME_FIRST_3 = 'Cho';

// Test specific variables
const VALID_QUIZ_NAME = 'Quiz name';
const VALID_QUIZ_DESC = 'Quiz description';
const VALID_QUESTION_BODY = {
  question: 'What is capital of Australia?',
  timeLimit: 5,
  points: 10,
  thumbnailUrl: 'http://google.com/hello/meow/path.jpg',
  answerOptions: [
    { answer: 'Sydney', correct: false },
    { answer: 'Canberra', correct: true },
    { answer: 'Melbourne', correct: false },
  ],
};
const INVALID_SESSION = 'invalid-session';
const INVALID_QUIZ_ID = -1;
const INVALID_GAME_ID = -1;

/**
 * Helper function to advance game to FINAL_RESULTS state
 *
 * @param session - Admin's session id
 * @param quizId - Quiz id
 * @param gameId - Game id
 * @param numQuestions - Number of questions in the quiz
 *
 * @returns - nothing, is a void function
 */
const advanceGameToFinalResults = (session: string, quizId: number, gameId: number, numQuestions: number) => {
  reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.GO_TO_ANSWER);

  // For remaining questions cycle through them
  for (let i = 1; i < numQuestions; i++) {
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.NEXT_QUESTION);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.SKIP_COUNTDOWN);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.GO_TO_ANSWER);
  }

  reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.GO_TO_FINAL_RESULTS);
};

// Success test cases
describe('Success test cases', () => {
  // Define universal variables
  let session: string;
  let quizId: number;
  let gameId: number;
  let correctAnswerId: number;
  let questionId: number;

  // Set up a game before each test
  beforeEach(() => {
    // Clears application state
    reqClear();

    // Register a user
    const adminRes = reqAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    session = (adminRes.body as AuthSuccess).session;

    // Create a quiz
    const quizRes = reqQuizCreate(session, VALID_QUIZ_NAME, VALID_QUIZ_DESC);
    quizId = (quizRes.body as QuizIdReturn).quizId;

    // Create a question
    reqQuizQuestionCreate(session, quizId, VALID_QUESTION_BODY);

    // Fetch quiz info
    const quizInfoRes = reqQuizInfo(session, quizId);
    const quizInfo = quizInfoRes.body as QuizInfo;

    // Get question id
    questionId = quizInfo.questions[0].questionId;

    // Get the correct answer id from quiz info
    correctAnswerId = (quizInfo.questions[0].answerOptions.find(answer => answer.correct)!).answerId;

    // Start game
    const gameRes = reqQuizGameStart(session, quizId, { autoStartNum: 2 });
    gameId = (gameRes.body as GameIdReturn).gameId;
  });

  test('Successfully returns correct results for a two player game', () => {
    // Player 1 joins
    const player1Res = reqPlayerJoin(gameId, NAME_FIRST);
    const player1Id = (player1Res.body as PlayerIdReturn).playerId;

    // Player 2 joins which will autostart the game
    const player2Res = reqPlayerJoin(gameId, NAME_FIRST_2);
    const player2Id = (player2Res.body as PlayerIdReturn).playerId;

    // Move game forward to QUESTION_OPEN state
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.NEXT_QUESTION);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.SKIP_COUNTDOWN);

    // Player 1 answers correctly first
    reqPlayerSubmitAnswer(player1Id, 1, [correctAnswerId]);

    // Player 2 answers correctly second
    reqPlayerSubmitAnswer(player2Id, 1, [correctAnswerId]);

    // Move game forward to FINAL_RESULTS state
    advanceGameToFinalResults(session, quizId, gameId, 1);

    // Fetch results
    const resultsRes = reqQuizGameResults(session, quizId, gameId);
    expect(resultsRes.statusCode).toStrictEqual(HTTP_STATUS.OK);
    const resultsBody = resultsRes.body as FinalResults;

    // Calculate player ranking and scores
    // Kim (1st correct) = 10 * (1/1) = 10
    // Chi (2nd correct) = 10 * (1/2) = 5
    expect(resultsBody.usersRankedByScore).toStrictEqual([
      { playerName: NAME_FIRST, score: 10 },
      { playerName: NAME_FIRST_2, score: 5 },
    ]);

    // Verify question results
    const qResult = resultsBody.questionResults[0];
    expect(resultsBody.questionResults.length).toStrictEqual(1);
    expect(qResult.questionId).toStrictEqual(questionId);

    // playersCorrect is alphabetically sorted
    expect(qResult.playersCorrect).toStrictEqual([NAME_FIRST_2, NAME_FIRST]);
    expect(qResult.percentCorrect).toStrictEqual(100);

    // averageAnswerTime should be a positive number
    expect(qResult.averageAnswerTime).toBeGreaterThanOrEqual(0);
  });

  test('Successfully returns correct results for a multi player game', () => {
    // Player 1 joins
    const player1Res = reqPlayerJoin(gameId, NAME_FIRST);
    const player1Id = (player1Res.body as PlayerIdReturn).playerId;

    // Player 2 joins - autostarts game
    const player2Res = reqPlayerJoin(gameId, NAME_FIRST_2);

    // Player 3 - will not submit an answer
    reqPlayerJoin(gameId, NAME_FIRST_3);

    // Move game state forward to QUESTION_OPEN
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.NEXT_QUESTION);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.SKIP_COUNTDOWN);

    // Player 1 answers correctly
    reqPlayerSubmitAnswer(player1Id, 1, [correctAnswerId]);

    // Player 2 answers incorrectly - assume first answer is incorrect
    const quizInfo = reqQuizInfo(session, quizId).body as QuizInfo;
    const incorrectAnswerId = (quizInfo.questions[0].answerOptions.find(answer => !answer.correct)!).answerId;
    reqPlayerSubmitAnswer((player2Res.body as PlayerIdReturn).playerId, 1, [incorrectAnswerId]);

    // Go to FINAL_RESULTS state
    advanceGameToFinalResults(session, quizId, gameId, 1);

    const resultsRes = reqQuizGameResults(session, quizId, gameId);
    expect(resultsRes.statusCode).toStrictEqual(HTTP_STATUS.OK);
    const resultsBody = resultsRes.body as FinalResults;

    // Verify player scores and ranking
    expect(resultsBody.usersRankedByScore).toStrictEqual([
      { playerName: NAME_FIRST, score: 10 },
      { playerName: NAME_FIRST_2, score: 0 },
      { playerName: NAME_FIRST_3, score: 0 },
    ]);

    // Verify question results
    const qResult = resultsBody.questionResults[0];
    expect(qResult.playersCorrect).toStrictEqual([NAME_FIRST]);
    expect(qResult.percentCorrect).toStrictEqual(Math.round(100 / 3)); // 33%
  });

  test('Correct return when no one answers correctly', () => {
    // Player 1 joins
    const player1Res = reqPlayerJoin(gameId, NAME_FIRST);
    const player1Id = (player1Res.body as PlayerIdReturn).playerId;

    // Player 2 joins
    reqPlayerJoin(gameId, NAME_FIRST_2);

    // Game starts
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.SKIP_COUNTDOWN);

    // Player 1 answers incorrectly and player 2 doesn't answer
    const quizInfo = reqQuizInfo(session, quizId).body as QuizInfo;
    const incorrectAnswerId = (quizInfo.questions[0].answerOptions.find(answer => !answer.correct)!).answerId;
    reqPlayerSubmitAnswer(player1Id, 1, [incorrectAnswerId]);

    // Move game to FINAL_RESULTS state
    advanceGameToFinalResults(session, quizId, gameId, 1);

    const resultsRes = reqQuizGameResults(session, quizId, gameId);
    expect(resultsRes.statusCode).toStrictEqual(HTTP_STATUS.OK);
    const resultsBody = resultsRes.body as FinalResults;

    // All players should have a score of 0 and alphabetical order
    expect(resultsBody.usersRankedByScore).toStrictEqual([
      { playerName: NAME_FIRST_2, score: 0 },
      { playerName: NAME_FIRST, score: 0 },
    ]);

    // Question results should reflect no correct answers
    const qResult = resultsBody.questionResults[0];
    expect(qResult.playersCorrect).toStrictEqual([]);
    expect(qResult.percentCorrect).toStrictEqual(0);
    expect(qResult.averageAnswerTime).toBeGreaterThanOrEqual(0); // Only Player 1 answered
  });

  test('Correctly handles multiple correct answers submitted in reverse alphabetical order', () => {
    // Clear and create new quiz with multiple correct answers
    reqClear();
    const adminRes = reqAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    session = (adminRes.body as AuthSuccess).session;
    const quizRes = reqQuizCreate(session, VALID_QUIZ_NAME, VALID_QUIZ_DESC);
    quizId = (quizRes.body as QuizIdReturn).quizId;

    // Create question with multiple correct answers in alphabetical order
    // Answer text determines the order for black box testing
    const multiCorrectQuestion = {
      question: 'Which are programming languages?',
      timeLimit: 5,
      points: 10,
      thumbnailUrl: 'http://google.com/hello/meow/path.jpg',
      answerOptions: [
        { answer: 'A Python', correct: true },
        { answer: 'B HTML', correct: false },
        { answer: 'C JavaScript', correct: true },
        { answer: 'D TypeScript', correct: true },
      ],
    };
    reqQuizQuestionCreate(session, quizId, multiCorrectQuestion);

    // Get answer IDs for correct answers, sorted by answer text in reverse
    const quizInfo = reqQuizInfo(session, quizId).body as QuizInfo;
    const correctAnswers = quizInfo.questions[0].answerOptions
      .filter(ans => ans.correct)
      .sort((a, b) => b.answer.localeCompare(a.answer)) // Reverse alphabetical by answer text
      .map(ans => ans.answerId);

    // Start game
    const gameRes = reqQuizGameStart(session, quizId, { autoStartNum: 1 });
    gameId = (gameRes.body as GameIdReturn).gameId;

    // Player joins
    const playerRes = reqPlayerJoin(gameId, NAME_FIRST);
    const playerId = (playerRes.body as PlayerIdReturn).playerId;

    // Move to QUESTION_OPEN
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.NEXT_QUESTION);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.SKIP_COUNTDOWN);

    // Submit answers in reverse order to test sorting
    reqPlayerSubmitAnswer(playerId, 1, correctAnswers);

    // Move to FINAL_RESULTS
    advanceGameToFinalResults(session, quizId, gameId, 1);

    // Verify results
    const resultsRes = reqQuizGameResults(session, quizId, gameId);
    expect(resultsRes.statusCode).toStrictEqual(HTTP_STATUS.OK);
    const resultsBody = resultsRes.body as FinalResults;

    expect(resultsBody.usersRankedByScore).toStrictEqual([
      { playerName: NAME_FIRST, score: 10 },
    ]);
    expect(resultsBody.questionResults[0].playersCorrect).toStrictEqual([NAME_FIRST]);
    expect(resultsBody.questionResults[0].percentCorrect).toStrictEqual(100);
  });
});

describe('Error test cases', () => {
  // Define universal variables
  let session: string;
  let quizId: number;
  let gameId: number;

  beforeEach(() => {
    // Clear application state before each test
    reqClear();

    // Register admin user
    const adminRes = reqAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    session = (adminRes.body as AuthSuccess).session;

    // Create quiz
    const quizRes = reqQuizCreate(session, VALID_QUIZ_NAME, VALID_QUIZ_DESC);
    quizId = (quizRes.body as QuizIdReturn).quizId;

    // Create question
    reqQuizQuestionCreate(session, quizId, VALID_QUESTION_BODY);

    // Start game
    const gameRes = reqQuizGameStart(session, quizId, { autoStartNum: 1 });
    gameId = (gameRes.body as GameIdReturn).gameId;
  });

  test('Fails due to invalid session', () => {
    const res = reqQuizGameResults(INVALID_SESSION, quizId, gameId);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.UNAUTHORISED,
      message: expect.any(String),
    });
  });

  test('Fails due to user not being an owner of the quiz', () => {
    // Register a second user
    const user2Res = reqAuthRegister(USER_EMAIL_2, USER_PASSWORD, NAME_FIRST_2, NAME_LAST);
    const session2 = (user2Res.body as AuthSuccess).session;

    // Try to access the first user's quiz game results
    const res = reqQuizGameResults(session2, quizId, gameId);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);
    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INVALID_QUIZ_ID,
      message: expect.any(String),
    });
  });

  test('Fails due to invalid quizId', () => {
    const res = reqQuizGameResults(session, INVALID_QUIZ_ID, gameId);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);
    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INVALID_QUIZ_ID,
      message: expect.any(String),
    });
  });

  test('Fails due to invalid gameId', () => {
    const res = reqQuizGameResults(session, quizId, INVALID_GAME_ID);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INVALID_GAME_ID,
      message: expect.any(String),
    });
  });

  test('Fails due to game not being in FINAL_RESULTS state LOBBY', () => {
    const res = reqQuizGameResults(session, quizId, gameId);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INCOMPATIBLE_GAME_STATE,
      message: expect.any(String),
    });
  });

  test('Fails due to game not being in FINAL_RESULTS state ANSWER_SHOW', () => {
    reqPlayerJoin(gameId, 'Player');

    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.NEXT_QUESTION);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.SKIP_COUNTDOWN);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.GO_TO_ANSWER);

    const res = reqQuizGameResults(session, quizId, gameId);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INCOMPATIBLE_GAME_STATE,
      message: expect.any(String),
    });
  });
});
