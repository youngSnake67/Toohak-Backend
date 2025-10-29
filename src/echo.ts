// Do not delete this file before iteration 3
import { ErrorObject, EchoObject } from './interfaces';

/**
 * Returns the input value if valid, or an ErrorObject if the input
 * is an object containing the property `{ echo: 'echo' }`.
 *
 * @param {string | EchoObject} value - The value to echo back. Can be a string or an object.
 * @returns {string | EchoObject | ErrorObject} Returns the original value for valid input,
 * or an ErrorObject if the input is an object with `{ echo: 'echo' }`.
 */

function echo(value: string | EchoObject): string | EchoObject | ErrorObject {
  if (typeof value === 'object' && value !== null && value.echo === 'echo') {
    return {
      error: 'INVALID_ECHO',
      message: 'Cannot echo an object with the property \'echo\'.'
    } as ErrorObject;
  }
  return value;
}

export { echo };
