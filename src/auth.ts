import { getData } from './dataStore';
import { DataStore, StoredUser, EmptyObject, AuthSuccess, UserDetails } from './interfaces';
import { generateSessionId, getUserIdFromSession, removeSession } from './sessions';
import {
  findUserById,
  findUserByEmail,
  validateEmail,
  validateName,
  validatePassword
} from './helpers';
import { AUTH_DEFAULTS, ERROR_MESSAGES, ERROR_TYPES, NameType } from './constants';
import bcrypt from 'bcrypt';
import { ToohakError } from './toohakError';

/**
 * Given a registered user's email and password, returns their sessionId.
 *
 * @param {string} email - A string containing the user's email.
 * @param {string} password - A string containing the user's password.
 *
 * @throws {ToohakError} If credentials are invalid.
 * @returns {AuthSuccess} - On success, an object containing the new sessionId.
 */
function adminAuthLogin(email: string, password: string): AuthSuccess {
  const data: DataStore = getData();
  const user = findUserByEmail(email);

  if (!user) {
    throw new ToohakError(ERROR_TYPES.INVALID_CREDENTIALS, ERROR_MESSAGES.EMAIL_NONEXISTENT);
  }

  // compare the password hashed and password and extract salt and hash to check
  const passwordMatches = bcrypt.compareSync(password, user.password);

  if (!passwordMatches) {
    user.numFailedPasswordsSinceLastLogin++;
    throw new ToohakError(ERROR_TYPES.INVALID_CREDENTIALS, ERROR_MESSAGES.PASSWORD_INCORRECT);
  }

  // Successful login
  user.numSuccessfulLogins++;
  user.numFailedPasswordsSinceLastLogin = AUTH_DEFAULTS.NUM_FAILED_PASSWORDS_ON_SUCCESS;

  const sessionId = generateSessionId();
  data.sessions.push({
    sessionId: sessionId,
    userId: user.userId
  });

  return {
    session: sessionId
  };
}

/**
 * Given an active session, logs the user out by removing the session from the data store.
 *
 * @param {string} session - A string containing the user's session token.
 *
 * @throws {ToohakError} If the session is invalid.
 * @returns {EmptyObject} - Returns an empty object on success.
 */
function adminAuthLogout(session: string): EmptyObject {
  if (!getUserIdFromSession(session)) {
    throw new ToohakError(ERROR_TYPES.UNAUTHORISED, ERROR_MESSAGES.SESSION_INVALID);
  }

  removeSession(session);
  return {};
}

/**
 * Updates the details (email, first name, last name) for a logged-in admin user.
 *
 * @param {number} userId - The ID of the authenticated user.
 * @param {string} email - The new email for the user.
 * @param {string} nameFirst - The new first name for the user.
 * @param {string} nameLast - The new last name for the user.
 *
 * @throws {ToohakError} If the userId is invalid or any new details are invalid.
 * @returns {EmptyObject} - Returns an empty object on success.
 */
function adminUserDetailsUpdate(userId: number, email: string, nameFirst: string, nameLast: string): EmptyObject {
  const user = findUserById(userId);
  if (!user) {
    throw new ToohakError(ERROR_TYPES.UNAUTHORISED, ERROR_MESSAGES.USER_ID_INVALID);
  }

  // These helper functions will now throw an error if validation fails
  validateEmail(email, userId);
  validateName(nameFirst, NameType.FIRST);
  validateName(nameLast, NameType.LAST);

  // Update user details
  user.email = email;
  user.nameFirst = nameFirst;
  user.nameLast = nameLast;

  return {};
}

/**
 * Updates the password for a logged-in user, given their old and new passwords.
 *
 * @param {number} userId - The ID of the authenticated user.
 * @param {string} oldPassword - The user's current password.
 * @param {string} newPassword - The user's desired new password.
 *
 * @throws {ToohakError} If userId is invalid or passwords do not meet criteria.
 * @returns {EmptyObject} - Returns an empty object on success.
 */
function adminUserPasswordUpdate(userId: number, oldPassword: string, newPassword: string): EmptyObject {
  const user = findUserById(userId);
  if (!user) {
    throw new ToohakError(ERROR_TYPES.UNAUTHORISED, ERROR_MESSAGES.USER_ID_INVALID);
  }

  // check that password matches
  const oldPasswordMatches = bcrypt.compareSync(oldPassword, user.password);

  if (!oldPasswordMatches) {
    throw new ToohakError(ERROR_TYPES.INVALID_OLD_PASSWORD, ERROR_MESSAGES.OLD_PASSWORD_INCORRECT);
  }

  // stop them from reusing same password
  const samePassword = bcrypt.compareSync(newPassword, user.password);

  if (samePassword) {
    throw new ToohakError(ERROR_TYPES.INVALID_NEW_PASSWORD, ERROR_MESSAGES.NEW_PASSWORD_SAME_AS_OLD);
  }

  for (const oldHash of user.passwordHistory) {
    if (bcrypt.compareSync(newPassword, oldHash)) {
      throw new ToohakError(ERROR_TYPES.INVALID_NEW_PASSWORD, ERROR_MESSAGES.NEW_PASSWORD_USED_BEFORE);
    }
  }

  try {
    validatePassword(newPassword);
  } catch (e) {
    if (e instanceof ToohakError) {
      throw new ToohakError(ERROR_TYPES.INVALID_NEW_PASSWORD, e.message);
    }
    throw e;
  }

  const salt = 8;
  const newHashedPassword = bcrypt.hashSync(newPassword, salt);

  // Update password and history
  user.passwordHistory.push(user.password);
  user.password = newHashedPassword;

  return {};
}


/**
 * Registers a new user and creates a new session for them.
 *
 * @param {string} email - The email of the user to register.
 * @param {string} password - The password of the user to register.
 * @param {string} nameFirst - The first name of the user.
 * @param {string} nameLast - The last name of the user.
 *
 * @throws {ToohakError} If any of the registration details are invalid.
 * @returns {AuthSuccess} - On success, an object with the new sessionId.
 */
function adminAuthRegister(email: string, password: string, nameFirst: string, nameLast: string): AuthSuccess {
  const data: DataStore = getData();

  // These helpers will throw an error if validation fails, stopping execution
  validateEmail(email);
  validatePassword(password);
  validateName(nameFirst, NameType.FIRST);
  validateName(nameLast, NameType.LAST);

  const salt = 8;
  const hashedPassword = bcrypt.hashSync(password, salt);

  const newUser: StoredUser = {
    userId: data.users.length + 1,
    email,
    password: hashedPassword,
    nameFirst,
    nameLast,
    passwordHistory: [],
    numSuccessfulLogins: AUTH_DEFAULTS.NUM_SUCCESSFUL_LOGINS,
    numFailedPasswordsSinceLastLogin: AUTH_DEFAULTS.NUM_FAILED_PASSWORDS_ON_SUCCESS,
  };
  data.users.push(newUser);

  const sessionId = generateSessionId();
  data.sessions.push({
    sessionId: sessionId,
    userId: newUser.userId
  });

  return {
    session: sessionId
  };
}

/**
 * Returns details about the user associated with the given userId.
 *
 * @param {number} userId - The ID of the authenticated user.
 *
 * @throws {ToohakError} If the user is not found.
 * @returns {UserDetails} - On success, an object containing the user's details.
 */
function adminUserDetails(userId: number): UserDetails {
  const user = findUserById(userId);

  if (!user) {
    throw new ToohakError(ERROR_TYPES.UNAUTHORISED, ERROR_MESSAGES.USER_ID_INVALID);
  }

  return {
    user: {
      userId: user.userId,
      name: `${user.nameFirst} ${user.nameLast}`,
      email: user.email,
      numSuccessfulLogins: user.numSuccessfulLogins,
      numFailedPasswordsSinceLastLogin: user.numFailedPasswordsSinceLastLogin
    }
  };
}

export { adminAuthLogin, adminAuthLogout, adminUserDetailsUpdate, adminUserPasswordUpdate, adminAuthRegister, adminUserDetails };
