import { getData } from './dataStore';
import validator from 'validator';
import { StoredUser, ErrorObject } from './interfaces';

/**
 * A simple helper to create a standardized error object.
 * 
 * @param type - The error type string (e.g. 'UNAUTHORISED').
 * @param message - The error message.
 * 
 * @returns {ErrorObject} - A formatted error object.
 */
export function createError(type: string, message: string): ErrorObject {
  return { 
    error: type, 
    message: message 
  };
}

/**
 * Finds a user by their userId.
 * 
 * @param userId - The ID of the user to find.
 * 
 * @returns {StoredUser | undefined} - if found, otherwise undefined.
 */
export function findUserById(userId: number): StoredUser | undefined {
  return getData().users.find(user => user.userId === userId);
}

/**
 * Finds a user by their email.
 * 
 * @param email - The email of the user to find.
 * 
 * @returns {StoredUser | undefined} - if found, otherwise undefined.
 */
export function findUserByEmail(email: string): StoredUser | undefined {
  return getData().users.find(user => user.email === email);
}