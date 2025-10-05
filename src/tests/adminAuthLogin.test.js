import {adminAuthRegister, adminAuthLogin} from "./auth.js"
import {clear} from "./other.js"

const VALID_EMAIL = "test@example.com";
const VALID_PASSWORD = "Password123";
const VALID_NAME_FIRST = "Cristiano";
const VALID_NAME_LAST = "Ronaldo";

//different emails but still Valid
const RANDOM_EMAIL = "imadiff@example.com";
const RANDOM_PASSWORD = "diffyPassword123";

describe("This tests the adminAuthLogin function", () => {

    beforeEach(() => {
      clear();
    });

    describe("Success cases", () => {

      test("Matching email and password given", () => {

        //create random user
        const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);

        let result = adminAuthLogin(VALID_EMAIL, VALID_PASSWORD);

        expect(result).toStrictEqual({userId: user.userId});

      });

        
    });       
    
    describe("Error cases", () => {

      test("Email does not exist", () => {

        //create random user
        const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);
        
        const result = adminAuthLogin(RANDOM_EMAIL, VALID_PASSWORD);

        expect(result).toStrictEqual({error: "INVALID_CREDENTIALS", message: expect.any(String)});

      });

      test("Password is not correct for given email", () => {

        //Created random user
        const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);

        //correct matching email but wrong password
        const result = adminAuthLogin(VALID_EMAIL, RANDOM_PASSWORD);

        expect(result).toStrictEqual({error: "INVALID_CREDENTIALS", message: expect.any(String)})

      });

      test("Both email and password are incorrect", () => {
        // Create a random user
        const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);

        // wrong email and wrong password
        const result = adminAuthLogin(RANDOM_EMAIL, RANDOM_PASSWORD);

        expect(result).toStrictEqual({error: "INVALID_CREDENTIALS", message: expect.any(String)});
      });

    });    
});