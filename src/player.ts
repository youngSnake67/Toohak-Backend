import { getData } from './dataStore';
import { ToohakError } from './toohakError';
import { ERROR_TYPES, VALIDATION } from './constants';
import { Player, StoredGame } from './interfaces';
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

export function joinGame(gameId: number, playerName: string): { playerId: number } {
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

export function playerGuestStatus(playerid: number) {
  // access datastore
  const data = getData();

  let playerGame: StoredGame | undefined;
  let player: Player | undefined;

  for (const game of data.games) {
    player = game.players.find(p => p.playerId === playerid);

    if (player) {
      playerGame = game;
      break;
    }
  }

  if (!playerGame) {
    throw new ToohakError(ERROR_TYPES.INVALID_PLAYER_ID, `Player with ID ${playerid} does not exist`);
  }

  return {
    state: playerGame.state,
    numQuestions: (playerGame.questions)?.length,
    atQuestion: playerGame.atQuestion,
  };
}
