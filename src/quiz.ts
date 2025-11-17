import { getData } from './dataStore';
import {
  DataStore,
  QuizInfo,
  QuizIdReturn,
  EmptyObject,
  StoredQuiz,
  QuizListReturn,
  QuestionIdReturn,
  StoredQuestion,
  QuestionBody,
  StoredGame,
  GameIdReturn,
  QuizGameList,
  GameStatusReturn,
  FinalResults
} from './interfaces';
import {
  findAndVerifyQuizOwner,
  validateQuizName,
  validateQuizDescription,
  validateQuestionBody,
  getRandomColours,
  getCurrentUnixTimestamp,
  calculateGameResults,
  applyStateTransition
} from './helpers';
import {
  ERROR_MESSAGES,
  ERROR_TYPES,
  VALIDATION,
  GAME_ACTIONS,
  GAME_STATES,
} from './constants';
import { saveData } from './other';
import { ToohakError } from './toohakError';
import { validateSession } from './sessions';

/**
* Returns a list of the active and inactive games
*
* @param {number} userId - The ID of the authenticated user.
* @param {number} quizId - The identifier of the quiz to remove.
*
* @throws {ToohakError} If user/quiz not found or user is not authorised.
* @returns {QuizGameList} - A list of active and inactive Game ids in ascending order.
*/
function adminQuizGameList(userId: number, quizId: number): QuizGameList {
  const data: DataStore = getData();

  // This will throw an error if the quiz doesn't exist or isn't owned by the user.
  findAndVerifyQuizOwner(userId, quizId);

  // obtain the list of games belonging to the quiz
  const games: StoredGame[] = data.games.filter(currGame => currGame.quizId === quizId);
  const inactiveGamesList: number[] = [];
  const activeGamesList: number[] = [];

  // add the games to either the active games or the inactive games list.
  for (const game of games) {
    if (game.state === 'END') {
      inactiveGamesList.push(game.gameId);
    } else {
      activeGamesList.push(game.gameId);
    }
  }

  // sort the games in ascending order for both lists.
  inactiveGamesList.sort((a, b) => a - b);
  activeGamesList.sort((a, b) => a - b);

  const newGameList: QuizGameList = {
    activeGames: activeGamesList,
    inactiveGames: inactiveGamesList
  };

  return newGameList;
}

/*
 * Returns information about a given game
 *
 * @param {number} userId - The ID of the authenticated user.
 * @param {number} gameId - The ID of the game
 * @param {number} quizId - The numeric identifier of the quiz.
 * @throws {ToohakError} If quiz/question is not found or user is not authorised.
 * @returns {GameStatusReturn} - An object containing all the game info.
*/
function adminQuizGameInfo(userId: number, gameId: number, quizId: number): GameStatusReturn {
  const data: DataStore = getData();

  // throws an error if the quizId doesn't match the userId
  const { quiz } = findAndVerifyQuizOwner(userId, quizId);
  const totalTimeLimit = quiz.questions.reduce((sum, question) => sum + question.timeLimit, 0);

  // find the game
  const theGame = data.games.find(game => gameId === game.gameId) as StoredGame;
  if (!theGame || theGame.quizId !== quizId) {
    throw new ToohakError(ERROR_TYPES.INVALID_GAME_ID, ERROR_MESSAGES.INVALID_GAME_ID);
  }

  // construct the list of the player's names
  const nameList: string[] = [];
  for (const player of theGame.players) {
    nameList.push(player.name);
  }

  nameList.sort((a, b) => a.localeCompare(b));

  // create the questions list in alphabetical order
  const questionsList = quiz.questions.map(q => ({
    questionId: q.questionId,
    question: q.question,
    timeLimit: q.timeLimit,
    thumbnailUrl: q.thumbnailUrl,
    points: q.points,
    answerOptions: q.answerOptions.map(a => ({
      answerId: a.answerId,
      answer: a.answer,
      colour: a.colour,
      correct: a.correct
    }))
  }));
  questionsList.sort((a, b) => a.question.localeCompare(b.question));

  const info: GameStatusReturn = {
    state: theGame.state,
    atQuestion: theGame.atQuestion,
    players: nameList,
    metadata: {
      quizId: quiz.quizId,
      name: quiz.name,
      timeCreated: quiz.timeCreated,
      timeLastEdited: quiz.timeLastEdited,
      description: quiz.description,
      numQuestions: quiz.questions.length,
      questions: questionsList,
      timeLimit: totalTimeLimit,
      thumbnailUrl: quiz.thumbnailUrl
    }
  };
  return info;
}

/**
* Removes a specified question from a given quiz.
*
* @param {number} userId - The ID of the authenticated user.
* @param {number} quizId - The numeric identifier of the quiz.
* @param {number} questionId - The ID of the question to remove.
*
* @throws {ToohakError} If quiz/question is not found or user is not authorised.
* @returns {EmptyObject} - An empty object on success.
*/
function adminQuizQuestionRemove(userId: number, quizId: number, questionId: number): EmptyObject {
  const data: DataStore = getData();
  const { quiz } = findAndVerifyQuizOwner(userId, quizId);

  const activeGames = data.games.filter(game => game.quizId === quizId && game.state !== 'END');
  if (activeGames.length > 0) {
    throw new ToohakError(ERROR_TYPES.ACTIVE_GAME_EXISTS, ERROR_MESSAGES.ACTIVE_GAME_EXISTS);
  }

  const questionIndex = quiz.questions.findIndex(currQues => currQues.questionId === questionId);
  if (questionIndex === -1) {
    throw new ToohakError(ERROR_TYPES.INVALID_QUESTION_ID, ERROR_MESSAGES.QUESTION_ID_NOT_IN_QUIZ);
  }

  quiz.questions.splice(questionIndex, 1);
  quiz.timeLastEdited = getCurrentUnixTimestamp();

  saveData();

  return {};
}

/**
* Updates the name of a quiz for an authenticated user.
*
* @param {number} userId - The ID of the authenticated user.
* @param {number} quizId - The numeric identifier of the quiz.
* @param {string} name - The new name for the quiz.
*
* @throws {ToohakError} If user/quiz not found, user not authorised, or name is invalid.
* @returns {EmptyObject} - An empty object on success.
*/
function adminQuizNameUpdate(userId: number, quizId: number, name: string): EmptyObject {
  const { quiz } = findAndVerifyQuizOwner(userId, quizId);
  validateQuizName(name, userId, quizId);

  quiz.name = name;
  quiz.timeLastEdited = getCurrentUnixTimestamp();

  saveData();

  return {};
}

/**
* Deletes a quiz permanently for an authenticated user.
*
* @param {number} userId - The ID of the authenticated user.
* @param {number} quizId - The identifier of the quiz to remove.
*
* @throws {ToohakError} If user/quiz not found or user is not authorised or if any active (non-ended) game exists for this quiz.
* @returns {EmptyObject} - An empty object on success.
*/
function adminQuizRemove(userId: number, quizId: number): EmptyObject {
  const data: DataStore = getData();

  // This will throw an error if the quiz doesn't exist or isn't owned by the user.
  findAndVerifyQuizOwner(userId, quizId);

  // --- NEW LOGIC for v2: Prevent deleting if any active game exists ---
  const activeGames = data.games.filter(game => game.quizId === quizId && game.state !== 'END');
  if (activeGames.length > 0) {
    throw new ToohakError(ERROR_TYPES.ACTIVE_GAME_EXISTS, ERROR_MESSAGES.ACTIVE_GAME_EXISTS);
  }

  const quizIndex: number = data.quizzes.findIndex(quiz => quiz.quizId === quizId);
  // We check index just in case, though findAndVerifyQuizOwner should have caught it.
  if (quizIndex !== -1) {
    data.quizzes.splice(quizIndex, 1);
  }

  saveData();

  return {};
}

/**
* Creates a new quiz for the authenticated user.
*
* @param {number} userId - The ID of the authenticated user.
* @param {string} name - The name of the new quiz.
* @param {string} description - The description of the new quiz.
*
* @throws {ToohakError} If user not found or quiz details are invalid.
* @returns {QuizIdReturn} - The quizId of the newly created quiz.
*/
function adminQuizCreate(userId: number, name: string, description: string): QuizIdReturn {
  const data: DataStore = getData();

  validateQuizName(name, userId);
  validateQuizDescription(description);

  data.quizIdCounter += 1;
  const newQuizId = data.quizIdCounter;
  const createdTimestamp = getCurrentUnixTimestamp();

  const newQuiz: StoredQuiz = {
    quizId: newQuizId,
    ownerId: userId,
    name: name,
    description: description,
    timeCreated: createdTimestamp,
    timeLastEdited: createdTimestamp,
    thumbnailUrl: '',
    questions: [],
  };

  data.quizzes.push(newQuiz);

  saveData();

  // Return the new quizId
  return {
    quizId: newQuizId
  };
}

/**
* Creates a new question for a specified quiz.
*
* @param {number} userId - The ID of the authenticated user.
* @param {number} quizId - The ID of the quiz to add the question to.
* @param {QuestionBody} questionBody - An object containing the new question's details.
*
* @throws {ToohakError} If quiz not found, user not authorised, or question body is invalid.
* @returns {QuestionIdReturn} - The new question's ID.
*/
function adminQuizQuestionCreate(userId: number, quizId: number, questionBody: QuestionBody): QuestionIdReturn {
  const data: DataStore = getData();
  const { quiz } = findAndVerifyQuizOwner(userId, quizId);
  validateQuestionBody(questionBody, quiz);

  data.questionIdCounter += 1;
  const newQuestionId = data.questionIdCounter;
  const uniqueColors = getRandomColours(questionBody.answerOptions.length);

  const newQuestion: StoredQuestion = {
    questionId: newQuestionId,
    question: questionBody.question,
    timeLimit: questionBody.timeLimit,
    points: questionBody.points,
    thumbnailUrl: questionBody.thumbnailUrl,
    answerOptions: questionBody.answerOptions.map((ans, index) => {
      data.answerIdCounter += 1;
      return {
        answerId: data.answerIdCounter,
        answer: ans.answer,
        correct: ans.correct,
        colour: uniqueColors[index],
      };
    }),
  };

  quiz.questions.push(newQuestion);
  quiz.timeLastEdited = getCurrentUnixTimestamp();

  saveData();

  // Return the new questionId
  return { questionId: newQuestionId };
}

/**
* Updates the details of a specific question within a quiz.
*
* @param {number} userId - The ID of the authenticated user.
* @param {number} quizId - The ID of the quiz containing the question.
* @param {number} questionId - The ID of the question to update.
* @param {QuestionBody} questionBody - The updated question details.
*
* @throws {ToohakError} If quiz/question not found, user not authorised, or question body is invalid.
* @returns {EmptyObject} - An empty object on success.
*/
function adminQuizQuestionUpdate(userId: number, quizId: number, questionId: number, questionBody: QuestionBody): EmptyObject {
  const data: DataStore = getData();
  const { quiz } = findAndVerifyQuizOwner(userId, quizId);

  const question = quiz.questions.find(q => q.questionId === questionId);
  if (!question) {
    throw new ToohakError(ERROR_TYPES.INVALID_QUESTION_ID, ERROR_MESSAGES.QUESTION_ID_NOT_IN_QUIZ);
  }

  validateQuestionBody(questionBody, quiz, questionId);

  const randomColors = getRandomColours(questionBody.answerOptions.length);
  question.question = questionBody.question;
  question.timeLimit = questionBody.timeLimit;
  question.points = questionBody.points;
  question.thumbnailUrl = questionBody.thumbnailUrl;
  question.answerOptions = questionBody.answerOptions.map((a, i) => ({
    // Try to reuse existing answerId if possible, otherwise generate a new one
    answerId: question.answerOptions[i]?.answerId ?? ++data.answerIdCounter,
    answer: a.answer,
    correct: a.correct,
    colour: randomColors[i],
  }));

  quiz.timeLastEdited = getCurrentUnixTimestamp();

  saveData();

  return {};
}

/**
* Returns a list of all the quizzes the authenticated user owns.
*
* @param {number} userId - The ID of the authenticated user.
*
* @throws {ToohakError} If user is not found.
* @returns {QuizListReturn} - An object containing the user's quiz list.
*/
function adminQuizList(userId: number): QuizListReturn {
  const data: DataStore = getData();

  const quizList = data.quizzes.filter(quiz => quiz.ownerId === userId).map(quiz => ({ quizId: quiz.quizId, name: quiz.name }));

  return { quizzes: quizList };
}

/**
* Retrieves all relevant information about a specific quiz for an authenticated user.
*
* @param {number} userId - The ID of the authenticated user.
* @param {number} quizId - The unique ID of the quiz.
*
* @throws {ToohakError} If user/quiz not found or user is not authorised.
* @returns {QuizInfo} - A detailed object about the quiz.
*/
function adminQuizInfo(userId: number, quizId: number): QuizInfo {
  const { quiz } = findAndVerifyQuizOwner(userId, quizId);
  const totalTimeLimit = quiz.questions.reduce((sum, question) => sum + question.timeLimit, 0);

  return {
    quizId: quiz.quizId,
    name: quiz.name,
    timeCreated: quiz.timeCreated,
    timeLastEdited: quiz.timeLastEdited,
    description: quiz.description,
    numQuestions: quiz.questions.length,
    questions: quiz.questions.map(q => ({
      questionId: q.questionId,
      question: q.question,
      timeLimit: q.timeLimit,
      thumbnailUrl: q.thumbnailUrl,
      points: q.points,
      answerOptions: q.answerOptions.map(a => ({
        answerId: a.answerId,
        answer: a.answer,
        colour: a.colour,
        correct: a.correct
      }))
    })),
    timeLimit: totalTimeLimit,
    thumbnailUrl: quiz.thumbnailUrl
  };
}

/**
* Updates the description of a quiz for an authenticated user.
*
* @param {number} userId - The ID of the authenticated user.
* @param {number} quizId - The unique identifier for the quiz.
* @param {string} description - The new description for the quiz.
*
* @throws {ToohakError} If user/quiz not found, user not authorised, or description is invalid.
* @returns {EmptyObject} - An empty object on success.
*/
function adminQuizDescriptionUpdate(userId: number, quizId: number, description: string): EmptyObject {
  const { quiz } = findAndVerifyQuizOwner(userId, quizId);
  validateQuizDescription(description);

  quiz.description = description;
  quiz.timeLastEdited = getCurrentUnixTimestamp();

  saveData();

  return {};
}

/**
* Updates the thumbnail URL for a quiz.
*
* @param {number} userId - The ID of the authenticated user.
* @param {number} quizId - The ID of the quiz.
* @param {string} thumbnailUrl - The URL of the updated thumbnail.
*
* @throws {ToohakError} If user/quiz not found, user not authorised, or URL is invalid.
* @returns {EmptyObject} - An empty object on success.
*/
function adminQuizThumbnailUpdate(userId: number, quizId: number, thumbnailUrl: string): EmptyObject {
  const { quiz } = findAndVerifyQuizOwner(userId, quizId);

  const lowercaseUrl = thumbnailUrl.toLowerCase();
  const hasValidExtension = VALIDATION.THUMBNAIL.VALID_EXTENSIONS.some((ext: string) => lowercaseUrl.endsWith(ext));
  const hasValidProtocol = VALIDATION.THUMBNAIL.VALID_PROTOCOLS.some((proto: string) => lowercaseUrl.startsWith(proto));

  if (!hasValidExtension || !hasValidProtocol) {
    throw new ToohakError(ERROR_TYPES.INVALID_THUMBNAIL, ERROR_MESSAGES.THUMBNAIL_INVALID_FORMAT);
  }

  quiz.thumbnailUrl = thumbnailUrl;
  quiz.timeLastEdited = getCurrentUnixTimestamp();

  saveData();

  return {};
}

/**
* Start a new game session for a quiz.
*
* Copies the quiz so that edits during an active game do not affect the game.
*
* @param {number} userId - The ID of the user starting the game
* @param {number} quizId - The ID of the quiz to start a game for
* @param {number} autoStartNum - Number of players to auto-start with (max 50)
*
* @throws {ToohakError} UNAUTHORISED - If user ID is invalid
* @throws {ToohakError} INVALID_QUIZ_ID - If quiz doesn't exist or user doesn't own it
* @throws {ToohakError} QUIZ_IS_EMPTY - If quiz has no questions
* @throws {ToohakError} INVALID_GAME - If autoStartNum exceeds 50
* @throws {ToohakError} MAX_ACTIVE_GAMES - If 10 or more active games exist for this quiz
*
* @returns {GameIdReturn} - Object containing the new game ID
*/
function adminQuizGameStart(userId: number, quizId: number, autoStartNum: number): GameIdReturn {
  const data = getData();

  // Verify quiz ownership
  const { quiz } = findAndVerifyQuizOwner(userId, quizId);

  // Check quiz has questions
  if (!quiz.questions || quiz.questions.length === 0) {
    throw new ToohakError(ERROR_TYPES.QUIZ_IS_EMPTY, ERROR_MESSAGES.QUIZ_IS_EMPTY);
  }

  // Validate autoStartNum (max 50)
  if (autoStartNum > 50) {
    throw new ToohakError(ERROR_TYPES.INVALID_GAME, ERROR_MESSAGES.INVALID_GAME);
  }

  // Check max active games (10)
  const activeGames = data.games.filter(g => g.quizId === quizId && g.state !== 'END');
  if (activeGames.length >= 10) {
    throw new ToohakError(ERROR_TYPES.MAX_ACTIVE_GAMES, ERROR_MESSAGES.MAX_ACTIVE_GAMES);
  }

  // Increment game counter
  data.gameIdCounter += 1;
  const newGameId = data.gameIdCounter;

  // Deep copy quiz questions
  const copiedQuestions = quiz.questions.map(q => ({
    ...q,
    answerOptions: q.answerOptions.map(a => ({ ...a })),
  }));

  // Create new game object
  const newGame: StoredGame = {
    gameId: newGameId,
    quizId: quiz.quizId,
    ownerId: userId,
    questions: copiedQuestions,
    state: 'LOBBY',
    atQuestion: 0,
    players: [],
    questionOpenTimes: [],
  };

  data.games.push(newGame);
  saveData();

  return { gameId: newGame.gameId };
}

/**
 * Calculates the final results for a completed quiz game.
 * Includes player scores and question specific stats and stuff.
 *
 * @param {string | undefined} session - The session token of the admin user.
 * @param {number} quizId - The id of the quiz.
 * @param {number} gameId - The id of the game session.
 *
 * @throws {ToohakError} UNAUTHORISED - If the session token is invalid.
 * @throws {ToohakError} INVALID_QUIZ_ID - If the quiz ID is invalid or the user does not own the quiz.
 * @throws {ToohakError} INVALID_GAME_ID - If the game ID does not refer to a valid game for this quiz.
 * @throws {ToohakError} INCOMPATIBLE_GAME_STATE - If the game is not in the FINAL_RESULTS state.
 *
 * @returns {FinalResults} An object containing ranked player scores and detailed
 * results for each question.
 */
export function adminQuizGameResults(session: string | undefined, quizId: number, gameId: number): FinalResults {
  // Fetch data and validate session
  const data = getData();
  const userId = validateSession(session);

  // Validate that the user owns the quiz
  findAndVerifyQuizOwner(userId, quizId);

  // Find the game and validate it
  const game = data.games.find(game => game.gameId === gameId);
  if (!game || game.quizId !== quizId) {
    throw new ToohakError(ERROR_TYPES.INVALID_GAME_ID, ERROR_MESSAGES.GAME_ID_INVALID);
  }

  // Handling for if the game in the FINAL_RESULTS state or not
  if (game.state !== GAME_STATES.FINAL_RESULTS) {
    throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_GAME_STATE);
  }

  // All calculations are in this helper function
  return calculateGameResults(game);
}

/**
 * Updates the state of a quiz game session by applying an action.
 *
 * Validates the user's ownership of the quiz, verifies the game exists,
 * checks if the action is valid, and ensures the action is compatible with
 * the current game state before applying the state transition.
 *
 * Valid state transitions:
 * - LOBBY: Can go to QUESTION_COUNTDOWN (NEXT_QUESTION) or END (END)
 * - QUESTION_COUNTDOWN: Can go to QUESTION_OPEN (SKIP_COUNTDOWN) or END (END)
 * - QUESTION_OPEN: Can go to ANSWER_SHOW (GO_TO_ANSWER) or END (END)
 * - ANSWER_SHOW: Can go to QUESTION_COUNTDOWN for next question or FINAL_RESULTS (NEXT_QUESTION), or END (END)
 * - FINAL_RESULTS: Can only go to END (END)
 * - Any state: Can go to FINAL_RESULTS (GO_TO_FINAL_RESULTS) or END (END)
 *
 * @param {number} userId - The ID of the user attempting to update the game
 * @param {number} quizId - The ID of the quiz that owns the game
 * @param {number} gameId - The ID of the game session to update
 * @param {string} action - The action to apply (NEXT_QUESTION, SKIP_COUNTDOWN, GO_TO_ANSWER, GO_TO_FINAL_RESULTS, END)
 *
 * @throws {ToohakError} INVALID_QUIZ_ID - If the quiz doesn't exist or the user doesn't own it
 * @throws {ToohakError} INVALID_GAME_ID - If the game doesn't exist within the specified quiz
 * @throws {ToohakError} INVALID_ACTION - If the action is not a valid game action
 * @throws {ToohakError} INCOMPATIBLE_GAME_STATE - If the action cannot be applied in the current game state
 *
 * @returns {EmptyObject} - An empty object on successful state update
 */
function adminQuizGameStateUpdate(
  userId: number,
  quizId: number,
  gameId: number,
  action: string
): EmptyObject {
  const data = getData();

  // Verify the user owns the quiz
  findAndVerifyQuizOwner(userId, quizId);

  // Find the game for this quiz
  const game = data.games.find(g => g.gameId === gameId && g.quizId === quizId);
  if (!game) {
    throw new ToohakError(ERROR_TYPES.INVALID_GAME_ID, ERROR_MESSAGES.GAME_ID_INVALID);
  }

  // Validate the action is a valid game action
  const validActions = Object.values(GAME_ACTIONS);
  if (!validActions.includes(action)) {
    throw new ToohakError(ERROR_TYPES.INVALID_ACTION, ERROR_MESSAGES.ACTION_INVALID);
  }

  // Apply state transition based on current state and action
  applyStateTransition(game, action);

  // Save the updated data
  saveData();

  return {};
}

export {
  adminQuizNameUpdate,
  adminQuizRemove,
  adminQuizCreate,
  adminQuizList,
  adminQuizInfo,
  adminQuizDescriptionUpdate,
  adminQuizQuestionCreate,
  adminQuizQuestionRemove,
  adminQuizThumbnailUpdate,
  adminQuizQuestionUpdate,
  adminQuizGameStart,
  adminQuizGameList,
  adminQuizGameInfo,
  adminQuizGameStateUpdate
};
