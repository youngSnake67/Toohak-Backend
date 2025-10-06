
import { adminAuthRegister, adminUserDetailsUpdate, adminUserDetails } from "../auth.js";
import { clear } from "../other.js";


//VALID DATA
const VALID_EMAIL = "test@example.com";
const VALID_PASSWORD = "Password123";
const VALID_NAME_FIRST = "John";
const VALID_NAME_LAST = "Smith";


const VALID_EMAIL2 = "imcool@example.com";
const VALID_PASSWORD2 = "Coolboys123";
const VALID_NAME_FIRST2 = "Bryan";
const VALID_NAME_LAST2 = "Thaseues";

//EDGE CASES

//Wrong ID
const WRONG_ID = 999;
// Invalid emails
const INVALID_EMAIL_FORMAT = "not-an-email";

// Names too short/long
const TOO_SHORT_NAME = "A"; // 1 char
const TOO_LONG_NAME = "ThisNameIsCoolButTooLongForWinningAndEatingApples"; // > 20 chars

// Invalid characters
const INVALID_FIRST_NAME = "J@hn"; // contains '@'
const INVALID_LAST_NAME = "Br0wn"; // contains digit


beforeEach(() => {
  clear(); 
});

describe("This tests the adminUserDetailsUpdate function",() => {

  describe("Success cases", () => {
    test("Successfully updates user details", () => {
     
      const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD,VALID_NAME_FIRST,VALID_NAME_LAST);

      expect(user).toStrictEqual({ userId: expect.any(Number) });

      const result = adminUserDetailsUpdate(user.userId, VALID_EMAIL2,VALID_NAME_FIRST2, VALID_NAME_LAST2);

      expect(result).toStrictEqual({});

      const updatedDetails = adminUserDetails(user.userId);

      expect(updatedDetails.user).toStrictEqual({
        userId: user.userId,
        email: VALID_EMAIL2,
        name: `${VALID_NAME_FIRST2} ${VALID_NAME_LAST2}`,
        numSuccessfulLogins: expect.any(Number),
        numFailedPasswordsSinceLastLogin: expect.any(Number),
      });

    });
  });

  describe("Error Cases", () => {

    test("Fails when userId does not exist", () => {

      const result = adminUserDetailsUpdate(
        WRONG_ID,
        VALID_EMAIL,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );

      expect(result).toStrictEqual({
        error: "UNAUTHORISED",
        message: expect.any(String),
      });

    });

    test("Email is wrong format", () => {
      const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);

      const result = adminUserDetailsUpdate(
        user.userId,
        INVALID_EMAIL_FORMAT,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );

      expect(result).toStrictEqual({
        error: "INVALID_EMAIL",
        message: expect.any(String),
      });

    });

    
    test("This fails when email is already used by another user", () => {

      const user1 = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);

      const user2 = adminAuthRegister(VALID_EMAIL2, VALID_PASSWORD2, VALID_NAME_FIRST2, VALID_NAME_LAST2);

      const result = adminUserDetailsUpdate(
        user2.userId,
        // email already taken
        VALID_EMAIL, 
        VALID_NAME_FIRST2,
        VALID_NAME_LAST2
      );

      expect(result).toStrictEqual({
        error: "INVALID_EMAIL",
        message: expect.any(String),
      });

    });


    test("This fails when first name length is too short", () => {
      const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);

      const result = adminUserDetailsUpdate(
        user.userId,
        VALID_EMAIL,
        TOO_SHORT_NAME,
        VALID_NAME_LAST
      );

      expect(result).toStrictEqual({
        error: "INVALID_FIRST_NAME",
        message: expect.any(String),
      });

    });

    test("This fails when first name length is too long", () => {
      const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);

      const result = adminUserDetailsUpdate(
        user.userId,
        VALID_EMAIL,
        TOO_LONG_NAME,
        VALID_NAME_LAST
      );

      expect(result).toStrictEqual({
        error: "INVALID_FIRST_NAME",
        message: expect.any(String),
      });

    });

    test("This test fails when first name contains invalid characters", () => {
      const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);

      const result = adminUserDetailsUpdate(
        user.userId,
        VALID_EMAIL,
        INVALID_FIRST_NAME,
        VALID_NAME_LAST
      );

      expect(result).toStrictEqual({
        error: "INVALID_FIRST_NAME",
        message: expect.any(String),
      });

    });

    test("This test fails when last name length is too short", () => {
      const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);

      const result = adminUserDetailsUpdate(
        user.userId,
        VALID_EMAIL,
        VALID_NAME_FIRST,
        TOO_SHORT_NAME
      );

      expect(result).toStrictEqual({
        error: "INVALID_LAST_NAME",
        message: expect.any(String),
      });

    });

    test("Fails when last name length is too long", () => {
      const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);

      const result = adminUserDetailsUpdate(
        user.userId,
        VALID_EMAIL,
        VALID_NAME_FIRST,
        TOO_LONG_NAME
      );

      expect(result).toStrictEqual({
        error: "INVALID_LAST_NAME",
        message: expect.any(String),
      });

    });

    test("This test fails when last name contains invalid characters", () => {
      const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);

      const result = adminUserDetailsUpdate(
        user.userId,
        VALID_EMAIL,
        VALID_NAME_FIRST,
        INVALID_LAST_NAME
      );

      expect(result).toStrictEqual({
        error: "INVALID_LAST_NAME",
        message: expect.any(String),
      });

    });



  });


    
})