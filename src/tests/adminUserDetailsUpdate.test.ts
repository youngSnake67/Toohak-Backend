import { adminAuthRegister, adminUserDetailsUpdate, adminUserDetails } from '../auth';
import { ToohakError } from '../toohakError';
import { AuthSuccess, UserDetails } from '../interfaces';
import { clear } from '../other';
import { getUserIdFromSession } from '../sessions';
import { ERROR_TYPES } from '../constants';

// Define valid user data for testing
const VALID_EMAIL = 'test@example.com';
const VALID_PASSWORD = 'Password123';
const VALID_NAME_FIRST = 'John';
const VALID_NAME_LAST = 'Smith';

// Define valid data for a second user
const VALID_EMAIL2 = 'imcool@example.com';
const VALID_PASSWORD2 = 'Coolboys123';
const VALID_NAME_FIRST2 = 'Bryan';
const VALID_NAME_LAST2 = 'Thaseues';

// Define edge case data for error testing
// A userId that is guaranteed not to exist
const WRONG_USER_ID = -1;
// An email with an incorrect format
const INVALID_EMAIL_FORMAT = 'not-an-email';

// Names that violate length constraints
const TOO_SHORT_NAME = 'A';
const TOO_LONG_NAME = 'ThisNameIsCoolButTooLongForWinningAndEatingApples';

// Names that contain invalid characters
const INVALID_FIRST_NAME = 'J@hn';
const INVALID_LAST_NAME = 'Br0wn';

// Clear all data before each test to ensure a clean state
beforeEach(() => {
  clear();
});

// Test suite for the adminUserDetailsUpdate function
describe('adminUserDetailsUpdate', () => {
  describe('Success cases', () => {
    // Test that a user's details can be successfully updated
    test('Successfully updates user details', () => {
      // Register a new user
      const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST) as AuthSuccess;
      expect(user).toStrictEqual({ session: expect.any(String) });
      const userId = getUserIdFromSession(user.session) as number;

      // Update the user's details
      const result = adminUserDetailsUpdate(userId, VALID_EMAIL2, VALID_NAME_FIRST2, VALID_NAME_LAST2);
      // Check that the function returns an empty object on success
      expect(result).toStrictEqual({});

      // Fetch the updated details to confirm the changes
      const updatedDetails = adminUserDetails(userId) as UserDetails;
      expect(updatedDetails.user).toStrictEqual({
        userId: expect.any(Number),
        email: VALID_EMAIL2,
        name: `${VALID_NAME_FIRST2} ${VALID_NAME_LAST2}`,
        numSuccessfulLogins: expect.any(Number),
        numFailedPasswordsSinceLastLogin: expect.any(Number),
      });
    });
  });

  describe('Error Cases', () => {
    // Test for an error when the provided user ID does not exist
    test('Fails when userId does not exist', () => {
      try {
        adminUserDetailsUpdate(
          WRONG_USER_ID,
          VALID_EMAIL,
          VALID_NAME_FIRST,
          VALID_NAME_LAST
        );
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.UNAUTHORISED);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // Test for an error when the new email has an invalid format
    test('Email is wrong format', () => {
      const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST) as AuthSuccess;
      const userId = getUserIdFromSession(user.session) as number;
      try {
        adminUserDetailsUpdate(
          userId,
          INVALID_EMAIL_FORMAT,
          VALID_NAME_FIRST,
          VALID_NAME_LAST
        );
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_EMAIL);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // Test for an error when the new email is already in use by another user
    test('This fails when email is already used by another user', () => {
      // Register two users
      adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST) as AuthSuccess;
      const user2 = adminAuthRegister(VALID_EMAIL2, VALID_PASSWORD2, VALID_NAME_FIRST2, VALID_NAME_LAST2) as AuthSuccess;
      const user2Id = getUserIdFromSession(user2.session) as number;

      // Attempt to update user2's email to user1's email
      try {
        adminUserDetailsUpdate(
          user2Id,
          VALID_EMAIL,
          VALID_NAME_FIRST2,
          VALID_NAME_LAST2
        );
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_EMAIL);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // Test for an error when the first name is too short
    test('This fails when first name length is too short', () => {
      const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST) as AuthSuccess;
      const userId = getUserIdFromSession(user.session) as number;
      try {
        adminUserDetailsUpdate(
          userId,
          VALID_EMAIL,
          TOO_SHORT_NAME,
          VALID_NAME_LAST
        );
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_FIRST_NAME);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // Test for an error when the first name is too long
    test('This fails when first name length is too long', () => {
      const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST) as AuthSuccess;
      const userId = getUserIdFromSession(user.session) as number;
      try {
        adminUserDetailsUpdate(
          userId,
          VALID_EMAIL,
          TOO_LONG_NAME,
          VALID_NAME_LAST
        );
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_FIRST_NAME);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // Test for an error when the first name contains invalid characters
    test('This test fails when first name contains invalid characters', () => {
      const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST) as AuthSuccess;
      const userId = getUserIdFromSession(user.session) as number;
      try {
        adminUserDetailsUpdate(
          userId,
          VALID_EMAIL,
          INVALID_FIRST_NAME,
          VALID_NAME_LAST
        );
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_FIRST_NAME);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // Test for an error when the last name is too short
    test('This test fails when last name length is too short', () => {
      const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST) as AuthSuccess;
      const userId = getUserIdFromSession(user.session) as number;
      try {
        adminUserDetailsUpdate(
          userId,
          VALID_EMAIL,
          VALID_NAME_FIRST,
          TOO_SHORT_NAME
        );
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_LAST_NAME);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // Test for an error when the last name is too long
    test('Fails when last name length is too long', () => {
      const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST) as AuthSuccess;
      const userId = getUserIdFromSession(user.session) as number;
      try {
        adminUserDetailsUpdate(
          userId,
          VALID_EMAIL,
          VALID_NAME_FIRST,
          TOO_LONG_NAME
        );
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_LAST_NAME);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // Test for an error when the last name contains invalid characters
    test('This test fails when last name contains invalid characters', () => {
      const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST) as AuthSuccess;
      const userId = getUserIdFromSession(user.session) as number;
      try {
        adminUserDetailsUpdate(
          userId,
          VALID_EMAIL,
          VALID_NAME_FIRST,
          INVALID_LAST_NAME
        );
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_LAST_NAME);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });
  });
});
