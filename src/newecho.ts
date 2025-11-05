// Do not delete this file
import { ToohakError } from './toohakError';
import { ERROR_TYPES } from './constants';

function echo(value: string): { value: string } {
  if (value === 'echo') {
    throw new ToohakError(ERROR_TYPES.INVALID_ECHO, 'You cannot echo the word echo itself');
  }

  return {
    value,
  };
}

export { echo };
