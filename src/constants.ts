// Name types for validateName helper function
export const NameType = {
  FIRST: 'first',
  LAST: 'last',
};

// Game action types
export const GAME_ACTIONS = {
  NEXT_QUESTION: 'NEXT_QUESTION',
  SKIP_COUNTDOWN: 'SKIP_COUNTDOWN',
  GO_TO_ANSWER: 'GO_TO_ANSWER',
  GO_TO_FINAL_RESULTS: 'GO_TO_FINAL_RESULTS',
  END: 'END',
};

// Game state types
export const GAME_STATES = {
  LOBBY: 'LOBBY',
  QUESTION_COUNTDOWN: 'QUESTION_COUNTDOWN',
  QUESTION_OPEN: 'QUESTION_OPEN',
  QUESTION_CLOSE: 'QUESTION_CLOSE',
  ANSWER_SHOW: 'ANSWER_SHOW',
  FINAL_RESULTS: 'FINAL_RESULTS',
  END: 'END',
};

// API error type strings
export const ERROR_TYPES = {
  // Auth & user errors
  UNAUTHORISED: 'UNAUTHORISED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  INVALID_EMAIL: 'INVALID_EMAIL',
  INVALID_FIRST_NAME: 'INVALID_FIRST_NAME',
  INVALID_LAST_NAME: 'INVALID_LAST_NAME',
  INVALID_PASSWORD: 'INVALID_PASSWORD',
  INVALID_OLD_PASSWORD: 'INVALID_OLD_PASSWORD',
  INVALID_NEW_PASSWORD: 'INVALID_NEW_PASSWORD',
  INVALID_ECHO: 'INVALID_ECHO', // For echo endpoint

  // Quiz & question errors
  INVALID_QUIZ_ID: 'INVALID_QUIZ_ID',
  INVALID_QUIZ_NAME: 'INVALID_QUIZ_NAME',
  DUPLICATE_QUIZ_NAME: 'DUPLICATE_QUIZ_NAME',
  INVALID_DESCRIPTION: 'INVALID_DESCRIPTION',
  INVALID_THUMBNAIL: 'INVALID_THUMBNAIL',
  INVALID_QUESTION: 'INVALID_QUESTION',
  INVALID_QUESTION_ID: 'INVALID_QUESTION_ID',
  INVALID_ANSWERS: 'INVALID_ANSWERS',
  INVALID_TIMELIMIT: 'INVALID_TIMELIMIT',
  ROUTE_NOT_FOUND: 'ROUTE_NOT_FOUND',
  INVALID_GAME_ID: 'INVALID_GAME_ID',

  // Game errors
  INVALID_GAME: 'INVALID_GAME',
  INVALID_ACTION: 'INVALID_ACTION',
  INCOMPATIBLE_GAME_STATE: 'INCOMPATIBLE_GAME_STATE',
  QUIZ_IS_EMPTY: 'QUIZ_IS_EMPTY',
  MAX_ACTIVE_GAMES: 'MAX_ACTIVE_GAMES',
  ACTIVE_GAME_EXISTS: 'ACTIVE_GAME_EXISTS',

  // Player errors
  INVALID_PLAYER_ID: 'INVALID_PLAYER_ID',
  INVALID_PLAYER_NAME: 'INVALID_PLAYER_NAME',
  INVALID_POSITION: 'INVALID_POSITION',
  INVALID_ANSWER_IDS: 'INVALID_ANSWER_IDS',
};

// Validation constants
export const VALIDATION = {
  USER: {
    NAME_MIN_LENGTH: 2,
    NAME_MAX_LENGTH: 20,
    NAME_REGEX: /^[a-zA-Z\s'-]+$/,
    PASSWORD_MIN_LENGTH: 8,
    PASSWORD_LETTER_REGEX: /[a-zA-Z]/,
    PASSWORD_NUMBER_REGEX: /\d/,
  },
  QUIZ: {
    NAME_MIN_LENGTH: 3,
    NAME_MAX_LENGTH: 30,
    NAME_REGEX: /^[a-zA-Z0-9 ]+$/,
    DESC_MAX_LENGTH: 100,
    TOTAL_TIME_LIMIT_SECONDS: 180,
  },
  QUESTION: {
    TEXT_MIN_LENGTH: 5,
    TEXT_MAX_LENGTH: 50,
    POINTS_MIN: 1,
    POINTS_MAX: 10,
    ANSWERS_MIN_COUNT: 2,
    ANSWERS_MAX_COUNT: 6,
    ANSWER_TEXT_MIN_LENGTH: 1,
    ANSWER_TEXT_MAX_LENGTH: 30,
  },
  THUMBNAIL: {
    VALID_EXTENSIONS: ['.jpg', '.jpeg', '.png'],
    URL_REGEX: /\.(jpg|jpeg|png)$/i,
    VALID_PROTOCOLS: ['http://', 'https://'],
  },
  PLAYER: {
    MIN_ANSWER_COUNT: 1,
    QUESTION_POSITION_MIN: 1,
    NAME_LETTER_COUNT: 5,
    NAME_DIGIT_COUNT: 3,
    NAME_LETTER_MIN_INDEX: 0,
    NAME_LETTER_MAX_INDEX: 25,
    NAME_DIGIT_MIN: 0,
    NAME_DIGIT_MAX: 9,
    NAME_REGEX: /^[a-zA-Z0-9 ]+$/,
  }
};

// User-facing error messages
export const ERROR_MESSAGES = {
  // General auth errors
  SESSION_INVALID: 'Session is empty or invalid.',
  USER_ID_INVALID: 'The provided userId does not refer to a valid user.',

  // Login errors
  EMAIL_NONEXISTENT: 'Email address does not exist.',
  PASSWORD_INCORRECT: 'Wrong password for provided email.',

  // Password update errors
  OLD_PASSWORD_INCORRECT: 'Old Password is not the correct old password.',
  NEW_PASSWORD_SAME_AS_OLD: 'Old Password and New Password match exactly.',
  NEW_PASSWORD_USED_BEFORE: 'New Password has already been used before by this user.',

  // Quiz errors
  QUESTION_ID_NOT_IN_QUIZ: 'The provided questionId does not exist in this quiz.',
  THUMBNAIL_INVALID_FORMAT: 'The thumbnailUrl must be a JPG, JPEG, or PNG file and must begin with http:// or https://.',
  ACTIVE_GAME_EXISTS: 'Any game for this quiz is not in END state',

  // Email validation
  EMAIL_INVALID_FORMAT: 'The email format is not valid.',
  EMAIL_TAKEN: 'Email has already been taken.',

  // Password validation
  PASSWORD_TOO_SHORT: `Password must be at least ${VALIDATION.USER.PASSWORD_MIN_LENGTH} characters long.`,
  PASSWORD_FORMAT: 'Password must contain at least one letter and one number.',

  // Quiz & question messages
  QUIZ_ID_INVALID: 'Quiz ID not found or user does not own quiz.',
  INVALID_QUIZ_NAME: `Name must be between ${VALIDATION.QUIZ.NAME_MIN_LENGTH} and ${VALIDATION.QUIZ.NAME_MAX_LENGTH} characters long and only contain alphanumeric characters and spaces.`,
  DUPLICATE_QUIZ_NAME: 'Name is already used by another quiz you own.',
  INVALID_DESCRIPTION: `Description cannot be more than ${VALIDATION.QUIZ.DESC_MAX_LENGTH} characters long.`,
  INVALID_QUESTION_LENGTH: `Question string must be between ${VALIDATION.QUESTION.TEXT_MIN_LENGTH} and ${VALIDATION.QUESTION.TEXT_MAX_LENGTH} characters.`,
  INVALID_QUESTION_POINTS: `Points must be between ${VALIDATION.QUESTION.POINTS_MIN} and ${VALIDATION.QUESTION.POINTS_MAX}.`,
  INVALID_ANSWERS_COUNT: `Must provide between ${VALIDATION.QUESTION.ANSWERS_MIN_COUNT} and ${VALIDATION.QUESTION.ANSWERS_MAX_COUNT} answerOptions.`,
  INVALID_ANSWERS_NO_CORRECT: 'At least one answer must be correct.',
  INVALID_ANSWERS_DUPLICATE: 'Answer strings must not be duplicates.',
  INVALID_ANSWERS_LENGTH: `Each answer must be between ${VALIDATION.QUESTION.ANSWER_TEXT_MIN_LENGTH} and ${VALIDATION.QUESTION.ANSWER_TEXT_MAX_LENGTH} characters.`,
  INVALID_TIMELIMIT_POSITIVE: 'Question timeLimit must be a positive number.',
  INVALID_TIMELIMIT_TOTAL: `Total quiz timeLimit cannot exceed the configured limit of ${VALIDATION.QUIZ.TOTAL_TIME_LIMIT_SECONDS} seconds.`,
  INVALID_THUMBNAIL_EMPTY: 'Thumbnail URL cannot be an empty string',
  INVALID_GAME_ID: 'The game does not exist',

  // Game errors
  GAME_ID_INVALID: 'Game ID does not refer to a valid game within this quiz.',
  INVALID_GAME: 'autoStartNum must not exceed 50.',
  ACTION_INVALID: 'Action provided is not a valid action.',
  INCOMPATIBLE_STATE_TRANSITION: 'Action cannot be applied in the current game state.',
  INCOMPATIBLE_GAME_STATE: 'Game is not in LOBBY state.',
  QUIZ_IS_EMPTY: 'Quiz must have at least one question to start a game.',
  MAX_ACTIVE_GAMES: 'Maximum of 10 active games reached for this quiz.',

  // Player errors
  PLAYER_ID_INVALID: 'Player ID does not exist.',
  PLAYER_NAME_INVALID_CHARS: 'Name contains invalid characters.',
  PLAYER_NAME_DUPLICATE: 'Name already exists in this game.',
  PLAYER_NAME_EMPTY: 'Name cannot be empty or all spaces.',
  GAME_ID_NOT_FOUND: 'Game ID does not exist.',
  GAME_NOT_IN_LOBBY: 'Game is not in LOBBY state.',
  POSITION_INVALID: 'Question position is not valid for this game.',
  POSITION_NOT_CURRENT: 'Game is not currently on this question.',
  GAME_STATE_INVALID_FOR_ANSWER: 'Game is not in QUESTION_OPEN state.',
  GAME_STATE_INVALID_FOR_QUESTION_INFO: 'Cannot retrieve question info in current game state.',
  ANSWER_IDS_EMPTY: 'At least one answer ID must be provided.',
  ANSWER_IDS_DUPLICATE: 'Answer IDs must not contain duplicates.',
  ANSWER_IDS_INVALID: 'One or more answer IDs are not valid for this question.',
};

// Default numerical values for new user registration
export const AUTH_DEFAULTS = {
  NUM_SUCCESSFUL_LOGINS: 1,
  NUM_FAILED_PASSWORDS_ON_SUCCESS: 0,
};

// HTTP Status Codes
export const HTTP_STATUS = {
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORISED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404
};

// Routes
export const ROUTES = {
  BASE: '/v1',
  ADMIN: {
    BASE: '/v1/admin',
    AUTH: {
      LOGIN: '/v1/admin/auth/login',
      LOGOUT: '/v1/admin/auth/logout',
      REGISTER: '/v1/admin/auth/register',
    },
    USER: {
      DETAILS: '/v1/admin/user/details',
      PASSWORD: '/v1/admin/user/password',
    },
    QUIZ: {
      BASE: '/v1/admin/quiz',
      LIST: '/v1/admin/quiz/list',
      BY_ID: '/v1/admin/quiz/:quizid',
      BY_ID2: '/v2/admin/quiz/:quizid',
      NAME: '/v1/admin/quiz/:quizid/name',
      DESCRIPTION: '/v1/admin/quiz/:quizid/description',
      THUMBNAIL: '/v1/admin/quiz/:quizid/thumbnail',
      QUESTION: {
        CREATE: '/v1/admin/quiz/:quizid/question',
        BY_ID: '/v1/admin/quiz/:quizid/question/:questionid',
        BY_ID2: '/v2/admin/quiz/:quizid/question/:questionid',
        POSITION: '/v1/player/:playerid/question/:questionposition',
      },
      GAME: {
        START: '/v1/admin/quiz/:quizid/game/start',
        BY_ID: '/v1/admin/quiz/:quizid/game/:gameid',
        RESULTS: '/v1/admin/quiz/:quizid/game/:gameid/results',
        LIST: '/v1/admin/quiz/:quizid/games',
      }
    },
  },
  PLAYER: {
    JOIN: '/v1/player/join',
    GUEST_STATUS: '/v1/player/:playerid',
    QUESTION_ANSWER: '/v1/player/:playerid/question/:questionposition/answer',
    CURRENT_QUESTION: '/v1/player/:playerid/question/:questionposition',
    QUESTION_RESULTS: '/v1/player/:playerid/question/:questionposition/results',
    RESULTS: '/v1/player/:playerid/results',
  },
  CLEAR: '/v1/clear',
  ECHO: '/echo',

};

// Headers
export const HEADERS = {
  SESSION: 'session',
};

// Other constants
export const VALID_COLOURS = ['red', 'blue', 'green', 'yellow', 'purple', 'pink', 'orange'];
