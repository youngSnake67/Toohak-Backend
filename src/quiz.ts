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
  FinalResults,
  UserRank,
  QuestionResult,
  PlayerAnswer,
  Player,
} from './interfaces';
import {
  findUserById,
  findAndVerifyQuizOwner,
  validateQuizName,
  validateQuizDescription,
  validateQuestionBody,
  getRandomColours,
  getCurrentUnixTimestamp,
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

  if (!findUserById(userId)) {
    throw new ToohakError(ERROR_TYPES.UNAUTHORISED, ERROR_MESSAGES.USER_ID_INVALID);
  }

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
  if (!findUserById(userId)) {
    throw new ToohakError(ERROR_TYPES.UNAUTHORISED, ERROR_MESSAGES.USER_ID_INVALID);
  }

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

  if (!findUserById(userId)) {
    throw new ToohakError(ERROR_TYPES.UNAUTHORISED, ERROR_MESSAGES.USER_ID_INVALID);
  }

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

  if (!findUserById(userId)) {
    throw new ToohakError(ERROR_TYPES.UNAUTHORISED, ERROR_MESSAGES.USER_ID_INVALID);
  }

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

  if (!findUserById(userId)) {
    throw new ToohakError(ERROR_TYPES.UNAUTHORISED, ERROR_MESSAGES.USER_ID_INVALID);
  }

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
  if (!findUserById(userId)) {
    throw new ToohakError(ERROR_TYPES.UNAUTHORISED, ERROR_MESSAGES.USER_ID_INVALID);
  }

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
  if (!findUserById(userId)) {
    throw new ToohakError(ERROR_TYPES.UNAUTHORISED, ERROR_MESSAGES.USER_ID_INVALID);
  }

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

  // Check user exists
  const user = findUserById(userId);
  if (!user) {
    throw new ToohakError(ERROR_TYPES.UNAUTHORISED, ERROR_MESSAGES.USER_ID_INVALID);
  }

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
    questionOpenTime: 0,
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

  // Calculate Scores and Question Results
  const playerScores: Map<string, number> = new Map(game.players.map(player => [player.name, 0]));
  const questionResults: QuestionResult[] = [];

  game.questions.forEach((question, index) => {
    const questionPosition = index + 1;
    const questionPoints = question.points;
    const correctAnsIds = question.answerOptions.filter(a => a.correct).map(a => a.answerId).sort((a, b) => a - b);

    // Find all player submissions for the current question
    const submissions: { player: Player; answer: PlayerAnswer }[] = [];
    game.players.forEach((player) => {
      const answer = player.answers.find(answer => answer.questionPosition === questionPosition);
      if (answer) {
        submissions.push({ player, answer });
      }
    });

    // Determine who answered correctly and calculate scores
    const correctSubmissions = submissions.filter((sub) => {
      const submittedAnsIds = [...sub.answer.answerIds].sort((a, b) => a - b);
      return JSON.stringify(submittedAnsIds) === JSON.stringify(correctAnsIds);
    });

    // Sort correct submissions by time to determine rank for scoring
    correctSubmissions.sort((a, b) => a.answer.submittedAt - b.answer.submittedAt);

    correctSubmissions.forEach((sub, rankIndex) => {
      const rank = rankIndex + 1;
      const score = questionPoints * (1 / rank);
      const currentScore = playerScores.get(sub.player.name) || 0;
      playerScores.set(sub.player.name, currentScore + score);
    });

    // Calculate question-specific results for the final report
    const playersCorrectList = correctSubmissions.map(sub => sub.player.name).sort();
    let percentCorrect;
    if (game.players.length > 0) {
      percentCorrect = Math.round((playersCorrectList.length / game.players.length) * 100);
    } else {
      percentCorrect = 0;
    }

    // Calculate averageAnswerTime
    let averageAnswerTime = 0;
    if (submissions.length > 0 && game.questionOpenTime) {
      const totalAnswerTime = submissions.reduce((sum, s) => sum + (s.answer.submittedAt - game.questionOpenTime), 0);
      averageAnswerTime = Math.round(totalAnswerTime / submissions.length);
    }

    questionResults.push({
      questionId: question.questionId,
      playersCorrect: playersCorrectList,
      averageAnswerTime: averageAnswerTime,
      percentCorrect: percentCorrect,
    });
  });

  // Format final player ranking - final scores are rounded
  const usersRankedByScore: UserRank[] = Array.from(playerScores.entries()).map(([playerName, score]) => ({
    playerName,
    score: Math.round(score)
  }));

  // Sort by score then by name
  usersRankedByScore.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return a.playerName.localeCompare(b.playerName);
  });

  return {
    usersRankedByScore,
    questionResults,
  };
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

/**
 * Clears any active timers for a game.
 * Should be called when ending a game or transitioning to states where timers are not needed.
 *
 * @param {StoredGame} game - The game object whose timers should be cleared
 */
function clearGameTimers(game: StoredGame): void {
  if (game.countdownTimer) {
    clearTimeout(game.countdownTimer);
    game.countdownTimer = undefined;
  }
  if (game.questionTimer) {
    clearTimeout(game.questionTimer);
    game.questionTimer = undefined;
  }
}

/**
 * Automatically transitions from QUESTION_COUNTDOWN to QUESTION_OPEN after 3 seconds.
 * This is one of only two automatic transitions in the game.
 *
 * @param {number} gameId - The ID of the game to transition
 */
function autoTransitionToQuestionOpen(gameId: number): void {
  try {
    const data = getData();
    const game = data.games.find(g => g.gameId === gameId);
    
    if (!game || game.state !== 'QUESTION_COUNTDOWN') {
      // Game was ended or state changed before timer fired
      return;
    }
    
    game.state = 'QUESTION_OPEN';
    game.questionOpenTime = getCurrentUnixTimestamp();
    game.countdownTimer = undefined;
    
    // Now set up the automatic transition to QUESTION_CLOSE
    const currentQuestion = game.questions[game.atQuestion - 1];
    if (currentQuestion) {
      game.questionTimer = setTimeout(() => {
        autoTransitionToQuestionClose(gameId);
      }, currentQuestion.timeLimit * 1000);
    }
    
    saveData();
  } catch (error) {
    console.error(`Error in autoTransitionToQuestionOpen for game ${gameId}:`, error);
  }
}

/**
 * Automatically transitions from QUESTION_OPEN to QUESTION_CLOSE when time expires.
 * This is the second of only two automatic transitions in the game.
 * After this transition, the game WAITS for manual admin action (GO_TO_ANSWER).
 *
 * @param {number} gameId - The ID of the game to transition
 */
function autoTransitionToQuestionClose(gameId: number): void {
  try {
    const data = getData();
    const game = data.games.find(g => g.gameId === gameId);
    
    if (!game || game.state !== 'QUESTION_OPEN') {
      // Game was ended or state changed before timer fired
      return;
    }
    
    game.state = 'QUESTION_CLOSE';
    game.questionTimer = undefined;
    // Game now waits indefinitely at QUESTION_CLOSE until admin sends GO_TO_ANSWER
    saveData();
  } catch (error) {
    console.error(`Error in autoTransitionToQuestionClose for game ${gameId}:`, error);
  }
}

/**
 * Applies a state transition to a game based on the current state and action.
 *
 * This helper function implements the game state machine logic following these rules:
 * - Only TWO transitions are automatic (timer-based):
 *   1. QUESTION_COUNTDOWN -> QUESTION_OPEN (3 seconds)
 *   2. QUESTION_OPEN -> QUESTION_CLOSE (question timeLimit)
 * - ALL other transitions require manual admin actions
 * - QUESTION_CLOSE is a hard stop that requires GO_TO_ANSWER action
 *
 * @param {StoredGame} game - The game object to update
 * @param {string} action - The action to apply
 *
 * @throws {ToohakError} INCOMPATIBLE_GAME_STATE - If the action cannot be applied in the current state
 */
function applyStateTransition(game: StoredGame, action: string): void {
  const currentState = game.state;

  // END action can be applied from any state - clear all timers
  if (action === GAME_ACTIONS.END) {
    clearGameTimers(game);
    game.state = 'END';
    return;
  }

  // GO_TO_FINAL_RESULTS can be applied from any state except END - clear all timers
  if (action === GAME_ACTIONS.GO_TO_FINAL_RESULTS) {
    if (currentState === 'END') {
      throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_STATE_TRANSITION);
    }
    clearGameTimers(game);
    game.state = 'FINAL_RESULTS';
    game.atQuestion = 0;
    return;
  }

  // Handle state-specific transitions
  switch (currentState) {
    case 'LOBBY':
      // Manual transition: LOBBY -> QUESTION_COUNTDOWN
      if (action === GAME_ACTIONS.NEXT_QUESTION) {
        game.state = 'QUESTION_COUNTDOWN';
        game.atQuestion = 1;
        
        // Set up automatic 3-second timer to QUESTION_OPEN
        game.countdownTimer = setTimeout(() => {
          autoTransitionToQuestionOpen(game.gameId);
        }, 3000);
      } else {
        throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_STATE_TRANSITION);
      }
      break;

    case 'QUESTION_COUNTDOWN':
      // Manual transition: SKIP_COUNTDOWN cancels timer and goes immediately to QUESTION_OPEN
      if (action === GAME_ACTIONS.SKIP_COUNTDOWN) {
        // Clear the countdown timer
        if (game.countdownTimer) {
          clearTimeout(game.countdownTimer);
          game.countdownTimer = undefined;
        }
        
        game.state = 'QUESTION_OPEN';
        game.questionOpenTime = getCurrentUnixTimestamp();
        
        // Set up automatic timer for question timeLimit to QUESTION_CLOSE
        const currentQuestion = game.questions[game.atQuestion - 1];
        if (currentQuestion) {
          game.questionTimer = setTimeout(() => {
            autoTransitionToQuestionClose(game.gameId);
          }, currentQuestion.timeLimit * 1000);
        }
      } else {
        throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_STATE_TRANSITION);
      }
      break;

    case 'QUESTION_OPEN':
      // Manual transition: GO_TO_ANSWER cancels question timer and goes to ANSWER_SHOW
      if (action === GAME_ACTIONS.GO_TO_ANSWER) {
        // Clear the question timer
        if (game.questionTimer) {
          clearTimeout(game.questionTimer);
          game.questionTimer = undefined;
        }
        game.state = 'ANSWER_SHOW';
      } else {
        throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_STATE_TRANSITION);
      }
      break;

    case 'QUESTION_CLOSE':
      // Manual transition: GO_TO_ANSWER is the ONLY way to proceed from QUESTION_CLOSE
      // This is the critical manual stop after automatic timer expiration
      if (action === GAME_ACTIONS.GO_TO_ANSWER) {
        game.state = 'ANSWER_SHOW';
      } else {
        throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_STATE_TRANSITION);
      }
      break;

    case 'ANSWER_SHOW':
      // Manual transition: NEXT_QUESTION goes to next question or final results
      if (action === GAME_ACTIONS.NEXT_QUESTION) {
        // Check if there are more questions
        if (game.atQuestion < game.questions.length) {
          // Move to the next question
          game.state = 'QUESTION_COUNTDOWN';
          game.atQuestion += 1;
          
          // Set up automatic 3-second timer to QUESTION_OPEN
          game.countdownTimer = setTimeout(() => {
            autoTransitionToQuestionOpen(game.gameId);
          }, 3000);
        } else {
          // No more questions, go to final results
          game.state = 'FINAL_RESULTS';
          game.atQuestion = 0;
        }
      } else {
        throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_STATE_TRANSITION);
      }
      break;

    case 'FINAL_RESULTS':
      // From FINAL_RESULTS, only END action is valid (already handled above)
      throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_STATE_TRANSITION);

    case 'END':
      // No transitions allowed from END state
      throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_STATE_TRANSITION);

    default:
      throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_STATE_TRANSITION);
  }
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
