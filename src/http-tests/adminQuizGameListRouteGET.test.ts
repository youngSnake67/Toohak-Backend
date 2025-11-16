import { 
  reqQuizCreate, 
  reqAuthRegister, 
  reqClear, 
  reqQuizGameList, 
  reqQuizQuestionCreate, 
  reqPlayerJoin, 
  reqQuizGameStart, 
  reqQuizGameStateUpdate 
} from './wrappers';
import { AuthSuccess, GameIdReturn, QuizGameList, QuizIdReturn } from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES, GAME_ACTIONS, GAME_STATES } from '../constants';

// Test constants
const VALID_EMAIL = 'funky.email@gmail.com';
const VALID_PASSWORD = 'averyvalidpassword3';
const VALID_USER_NAME = 'Yuva';
const VALID_USER_LAST_NAME = 'Nagia';

const QUIZ_NAME = 'Yuva quiz';
const QUIZ_NAME2 = 'Yuva quiz2';
const QUIZ_NAME3 = 'No games quiz';
const VALID_DESCRIPTION = 'a very nice description';

const NON_EXISTENT_USER_ID = 'ajhsbdkashdkasdfsndjf';

const PLAYER_NAME = 'bob';
const PLAYER_NAME2 = 'steve';
const PLAYER_NAME3 = 'james';
const NON_EXISTENT_QUIZ_ID = 27381724817;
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

// Test suite for the reqQuizGameList function
describe('Tests for GET /v1/admin/quiz/:quizid/games', () => {
  // Define state variables to be used across tests
  let firstUserSession: string
  let firstQuiz1: number
  let firstQuiz2: number;
  
  let firstActiveGame: number
  let firstActiveGame2: number
  let firstActiveGame3: number
  let firstInactiveGame: number;

  let firstInactiveGame2: number
  let firstInactiveGame3: number
  let emptyQuiz: number;

  let secondInactiveGame: number
  let secondInactiveGame2: number
  let secondActiveGame: number;

  // This block runs before each test to set up game state
  beforeEach(() => {
    // Reset game application
    reqClear();

    // Register a primary user who will own quizzes
    let res = reqAuthRegister( VALID_EMAIL, VALID_PASSWORD, VALID_USER_NAME, VALID_USER_LAST_NAME);
    firstUserSession = (res.body as AuthSuccess).session;

    // Create first quiz for the primary user
    res = reqQuizCreate( firstUserSession, QUIZ_NAME, VALID_DESCRIPTION);
    firstQuiz1 = (res.body as QuizIdReturn).quizId;
    res = reqQuizQuestionCreate(firstUserSession, firstQuiz1, VALID_QUESTION_BODY);

    // Define states for first quiz
    // update the states of each active game to various states
    res = reqQuizGameStart(firstUserSession, firstQuiz1, { autoStartNum: 1 });
    firstActiveGame = (res.body as GameIdReturn).gameId;
    reqQuizGameStateUpdate(firstUserSession, firstQuiz1, firstActiveGame, GAME_ACTIONS.SKIP_COUNTDOWN);
    reqPlayerJoin(firstActiveGame, PLAYER_NAME);

    res = reqQuizGameStart(firstUserSession, firstQuiz1, { autoStartNum: 1 });
    firstActiveGame2 = (res.body as GameIdReturn).gameId;
    reqPlayerJoin(firstActiveGame, PLAYER_NAME2);
    reqQuizGameStateUpdate(firstUserSession, firstQuiz1, firstActiveGame2, GAME_ACTIONS.GO_TO_FINAL_RESULTS);

    res = reqQuizGameStart(firstUserSession, firstQuiz1, { autoStartNum: 1 });
    reqPlayerJoin(firstActiveGame, PLAYER_NAME3);
    firstActiveGame3 = (res.body as GameIdReturn).gameId;
    reqQuizGameStateUpdate(firstUserSession, firstQuiz1, firstActiveGame3, GAME_ACTIONS.GO_TO_ANSWER);

    // update the state of the game to END for each inactive game
    res = reqQuizGameStart(firstUserSession, firstQuiz1, { autoStartNum: 1 });
    firstInactiveGame = (res.body as GameIdReturn).gameId;
    reqQuizGameStateUpdate(firstUserSession, firstQuiz1, firstInactiveGame, GAME_STATES.END);

    res = reqQuizGameStart(firstUserSession, firstQuiz1, { autoStartNum: 1 });
    firstInactiveGame2 = (res.body as GameIdReturn).gameId;
    reqQuizGameStateUpdate(firstUserSession, firstQuiz1, firstInactiveGame2, GAME_STATES.END);

    res = reqQuizGameStart(firstUserSession, firstQuiz1, { autoStartNum: 1 });
    firstInactiveGame3 = (res.body as GameIdReturn).gameId;
    reqQuizGameStateUpdate(firstUserSession, firstQuiz1, firstInactiveGame3, GAME_STATES.END);

    // Create a second quiz for the primary user
    res = reqQuizCreate( firstUserSession, QUIZ_NAME2, VALID_DESCRIPTION);
    firstQuiz2 = (res.body as QuizIdReturn).quizId;

    res = reqQuizQuestionCreate(firstUserSession, firstQuiz2, VALID_QUESTION_BODY);

    res = reqQuizGameStart(firstUserSession, firstQuiz2, { autoStartNum: 1 });
    secondActiveGame = (res.body as GameIdReturn).gameId;

    res = reqQuizGameStart(firstUserSession, firstQuiz2, { autoStartNum: 1 });
    secondInactiveGame = (res.body as GameIdReturn).gameId;
    reqQuizGameStateUpdate(firstUserSession, firstQuiz2, secondInactiveGame, GAME_STATES.END);

    res = reqQuizGameStart(firstUserSession, firstQuiz2, { autoStartNum: 1 });
    secondInactiveGame2 = (res.body as GameIdReturn).gameId;
    reqQuizGameStateUpdate(firstUserSession, firstQuiz2, secondInactiveGame2, GAME_STATES.END);

    res = reqQuizCreate( firstUserSession, QUIZ_NAME3, VALID_DESCRIPTION);
    emptyQuiz = (res.body as QuizIdReturn).quizId;

    // At this point:
    // firstUserSession has two quizzes: firstQuiz1 and firstQuiz2
    // firstQuiz1 has 3 active games and 3 inactive games
    // firstQuiz2 has 2 inactive games and 1 active game
    // emptyQuiz has 0 games
  });

  describe('Success cases', () => {
    // Checks that the function returns an object with 2 empty lists if there are no games
    test('No games currently', () => {
      const res = reqQuizGameList(firstUserSession, emptyQuiz);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(res.body).toStrictEqual({ activeGames: [], inactiveGames: [] });
    });

    // Checks that that the games are properly listed
    test('This first quiz has 3 active games and 3 inactive games', () => {
      const res = reqQuizGameList(firstUserSession, firstQuiz1);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect((res.body as QuizGameList).activeGames).toStrictEqual(
        [
          firstActiveGame,
          firstActiveGame2,
          firstActiveGame3
        ].sort((a, b) => a - b)
      );
      expect((res.body as QuizGameList).inactiveGames).toStrictEqual(
        [
          firstInactiveGame,
          firstInactiveGame2,
          firstInactiveGame3
        ].sort((a, b) => a - b)
      );
    });

    // Check another quiz owned by the same user is returned properly.
    test('Second quiz has 2 inactive games and 1 active game', () => {
      const res = reqQuizGameList(firstUserSession, firstQuiz2);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect((res.body as QuizGameList).activeGames).toStrictEqual(
        [
          secondActiveGame,
        ]
      );
      expect((res.body as QuizGameList).inactiveGames).toStrictEqual(
        [
          secondInactiveGame,
          secondInactiveGame2
        ].sort((a, b) => a - b)
      );
    });

    test('The objects are not modified after calling reqQuizGameList', () => {
      const initialList = reqQuizGameList(firstUserSession, firstQuiz1);

      expect(initialList.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect((initialList.body as QuizGameList).activeGames).toStrictEqual(
        [
          firstActiveGame,
          firstActiveGame2,
          firstActiveGame3
        ].sort((a, b) => a - b)
      );
      expect((initialList.body as QuizGameList).inactiveGames).toStrictEqual(
        [
          firstInactiveGame,
          firstInactiveGame2,
          firstInactiveGame3
        ].sort((a, b) => a - b)
      );


      const secondList = reqQuizGameList(firstUserSession, firstQuiz1);

      expect(secondList.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(secondList).toStrictEqual(initialList);
    });
  });

  describe('Error cases', () => {
    // check that an error is returned if the userId cannot be found
    test('Invalid user ID', () => {
      // Use a non-existent user ID and expect an UNAUTHORISED error
      const res = reqQuizGameList(NON_EXISTENT_USER_ID, firstQuiz2);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String)
      });
    });

    test('quizId does not belong to the current user', () => {
      // Use a non-existent quiz ID and expect an FORBIDDEN error
      const res = reqQuizGameList(firstUserSession, NON_EXISTENT_QUIZ_ID);
      
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_QUIZ_ID,
        message: expect.any(String)
      });
    });
  });
});
