import { getData } from './dataStore';
import { ToohakError } from './toohakError';
import { ERROR_TYPES, VALIDATION, ERROR_MESSAGES } from './constants';
import { Player, DataStore, PlayerQuestionInfo, StoredGame, StoredQuestion, PublicAnswerOption } from './interfaces';
import randomInteger from 'random-int';

function generateRandomName(existingNames: string[]): string {
  const letters = 'abcdefghijklmnopqrstuvwxyz';

  let uniqueName = '';
  let found = false;

  while (!found) {
    // Pick 5 unique letters
    const letterArr: string[] = [];

    while (letterArr.length < 5) {
      // get the random letter
      const alphabetNumber = randomInteger(0, 25);
      const letter = letters[alphabetNumber];

      if (!letterArr.includes(String(letter))) {
        letterArr.push(String(letter));
      }
    }

    // Pick 3 unique numbers
    const numArr: string[] = [];
    while (numArr.length < 3) {
      const number = randomInteger(0, 9);

      if (!numArr.includes(String(number))) {
        numArr.push(String(number));
      }
    }

    const name = letterArr.join('') + numArr.join('');
    if (!existingNames.includes(name)) {
      uniqueName = name;
      found = true;
    }
  }

  return uniqueName;
}

function joinGame(gameId: number, playerName: string): { playerId: number } {
  const data = getData();

  // Find game given the code
  const game = data.games.find(g => g.gameId === gameId);

  // Game Id does not refer to a valid game
  if (!game) throw new ToohakError(ERROR_TYPES.INVALID_GAME_ID, `Game ID ${gameId} does not exist.`);

  // Game is not in LOBBY state
  if (game.state !== 'LOBBY') {
    throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, `Game ${gameId} is not in LOBBY state.`);
  }

  // Collect existing names in this game
  const existingNames = game.players.map(player => player.name);

  // Validate / generate name
  if (!playerName) {
    playerName = generateRandomName(existingNames);
  } else if (playerName.trim() === '') {
    // all spaces -> throw error
    throw new ToohakError(ERROR_TYPES.INVALID_PLAYER_NAME, 'Name contains invalid characters');
  } else {
    // Must be alphanumeric + spaces only
    if (!VALIDATION.USER.NAME_REGEX.test(playerName)) {
      throw new ToohakError(ERROR_TYPES.INVALID_PLAYER_NAME, 'name contains invalid characters');
    }

    // Must be unique
    if (existingNames.includes(playerName)) {
      throw new ToohakError(ERROR_TYPES.INVALID_PLAYER_NAME, `Name "${playerName}" already exists in this game.`);
    }
  }

  // Assign new playerId
  const playerId = data.playerIdCounter++;
  const newPlayer: Player = {
    playerId,
    name: playerName,
    answers: [],
    score: 0
  };

  game.players.push(newPlayer);

  return { playerId };
}

/**
* Retrieves the current question for a player in a game.
*
* @param {number} playerId - The ID of the player
* @param {number} questionPosition - The 1-based position of the question
*
* @throws {ToohakError} INVALID_PLAYER_ID - If player does not exist
* @throws {ToohakError} INCOMPATIBLE_GAME_STATE - If game is in LOBBY, QUESTION_COUNTDOWN, FINAL_RESULTS, or END
* @throws {ToohakError} INVALID_POSITION - If questionPosition is invalid or not the current question
*
* @returns {StoredQuestion} - The question object with answer options (without correctness)
*/

function adminPlayerQuestionInfo(playerId: number, questionPosition: number): PlayerQuestionInfo {
  const data: DataStore = getData();

  // Find the player and their game
  let playerGame: StoredGame | undefined;
  let playerObj: Player | undefined;

  for (const game of data.games) {
    playerObj = game.players.find(p => p.playerId === playerId);
    if (playerObj) {
      playerGame = game;
      break;
    }
  }

  if (!playerObj || !playerGame) {
    throw new ToohakError(ERROR_TYPES.INVALID_PLAYER_ID, ERROR_MESSAGES.INVALID_PLAYER_ID);
  }

  // Check game state
  const invalidStates: StoredGame['state'][] = ['LOBBY', 'QUESTION_COUNTDOWN', 'FINAL_RESULTS', 'END'];
  if (invalidStates.includes(playerGame.state)) {
    throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_GAME_STATE);
  }

  // Validate question position
  if (questionPosition < 1 || questionPosition > playerGame.questions.length || questionPosition !== playerGame.atQuestion) {
    throw new ToohakError(ERROR_TYPES.INVALID_POSITION, ERROR_MESSAGES.INVALID_POSITION);
  }

  // Get the current question
  const question: StoredQuestion = playerGame.questions[questionPosition - 1];

  // Return without correct answers
  const answerOptions: PublicAnswerOption[] = question.answerOptions.map(a => ({
    answerId: a.answerId,
    answer: a.answer,
    colour: a.colour
  }));

  const result: PlayerQuestionInfo = {
    questionId: question.questionId,
    question: question.question,
    timeLimit: question.timeLimit,
    thumbnailUrl: question.thumbnailUrl,
    points: question.points,
    answerOptions
  };

  return result;
}

export {
  joinGame,
  adminPlayerQuestionInfo,
};
