// Name types for validateName helper function
export const NameType = {
  FIRST: 'first',
  LAST: 'last',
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
};

// Default numerical values for new user registration
export const AUTH_DEFAULTS = {
  NUM_SUCCESSFUL_LOGINS: 1,
  NUM_FAILED_PASSWORDS_ON_SUCCESS: 0,
};

// Valid file extensions for thumbnails
export const THUMBNAIL_VALID_EXTENSIONS = ['.jpg', '.jpeg', '.png'];

// Valid URL protocols for thumbnails
export const THUMBNAIL_VALID_PROTOCOLS = ['http://', 'https://'];

// HTTP Status Codes
export const HTTP_STATUS = {
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORISED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404
};
