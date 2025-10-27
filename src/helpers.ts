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

