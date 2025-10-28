// Name types for validateName helper function
export const NameType = {
  FIRST: 'first',
  LAST: 'last',
}

// API error type strings
export const ERROR_TYPES = {
  UNAUTHORISED: 'UNAUTHORISED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  INVALID_OLD_PASSWORD: 'INVALID_OLD_PASSWORD',
  INVALID_NEW_PASSWORD: 'INVALID_NEW_PASSWORD',
};

// User-facing error messages
export const ERROR_MESSAGES = {
  // General Auth Errors
  SESSION_INVALID: 'Session is empty or invalid.',
  USER_ID_INVALID: 'This UserId does not exist.',
  
  // Login Errors
  EMAIL_NONEXISTENT: 'Email address does not exist.',
  PASSWORD_INCORRECT: 'Wrong password for provided email.',

  // Password Update Errors
  OLD_PASSWORD_INCORRECT: 'Old Password is not the correct old password.',
  NEW_PASSWORD_SAME_AS_OLD: 'Old Password and New Password match exactly.',
  NEW_PASSWORD_USED_BEFORE: 'New Password has already been used before by this user.',
};

// Default numerical values for new user registration
export const AUTH_DEFAULTS = {
  NUM_SUCCESSFUL_LOGINS: 1,
  NUM_FAILED_PASSWORDS_ON_SUCCESS: 0,
};