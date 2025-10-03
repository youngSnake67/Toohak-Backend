import {adminAuthRegister} from '../auth.js';
import {adminQuizCreate} from '../quiz.js';
import {clear} from '../other.js';

// Main user variables
const userEmail = 'z5476687@unsw.edu.au';
const userPassword = 'Iamkimchhoeu123';
const nameFirst = 'Kim';
const nameLast = 'Chhoeu';

// Test specific variables
const validName = 'Valid quiz';
const secondValidName = 'Valid quiz 2';
const validDesc = 'Valid quiz description';
const threeCharacterName = 'Dog';
const thirtyCharacterName = 'AQuizNameThatIs30CharactersLng';
const shortName = 'Hi';
const longName = 'Super long name longer than 30 characters';
const noDesc = '';
const hundredCharacters = 'a'.repeat(100);
const tooManyCharacters = 'a'.repeat(101);
const invalidCharacterName = 'Invalid@#@!';

describe('Success test cases', () => {
    // Reset the state of the application before running tests according to spec
    beforeEach(() => {
        clear();
    });

    // A valid user can create a quiz with a valid name and description
    // Function is expected to return a unique quizId
    test('Valid user successfully creates a quiz with valid inputs', () => {
        const user = adminAuthRegister(userEmail, userPassword, nameFirst, nameLast);
        const quiz = adminQuizCreate(user.userId, validName, validDesc);

        expect(quiz).toStrictEqual({
            quizId: expect.any(Number),
        });
    });

    // A valid user can create a quiz of name that is exactly 3 characters
    // Function is expected to return a unique quizId
    test('Valid user successfully creates a quiz with a 3 character name', () => {
        const user = adminAuthRegister(userEmail, userPassword, nameFirst, nameLast);
        const quiz = adminQuizCreate(user.userId, threeCharacterName, validDesc);

        expect(quiz).toStrictEqual({
            quizId: expect.any(Number),
        });
    });

    // A valid user can create a quiz of name that is exactly 30 characters
    // Function is expected to return a unique quizId
    test('Valid user successfully creates a quiz with a 30 character name', () => {
        const user = adminAuthRegister(userEmail, userPassword, nameFirst, nameLast);
        const quiz = adminQuizCreate(user.userId, thirtyCharacterName, validDesc);

        expect(quiz).toStrictEqual({
            quizId: expect.any(Number),
        });
    });

    // A valid user can create a quiz with an empty description
    // Function is expected to return a unique quizId
    test('Valid user successfully creates a quiz with an empty description', () => {
        const user = adminAuthRegister(userEmail, userPassword, nameFirst, nameLast);
        const quiz = adminQuizCreate(user.userId, validName, noDesc);

        expect(quiz).toStrictEqual({
            quizId: expect.any(Number),
        });
    });

    // A valid user can create a quiz with a desciption that is exactly 100 characters long
    // Function is expected to return a unique quizId
    test('Valid user successfully creates a quiz with a 100 character long description', () => {
        const user = adminAuthRegister(userEmail, userPassword, nameFirst, nameLast);
        const quiz = adminQuizCreate(user.userId, validName, hundredCharacters);

        expect(quiz).toStrictEqual({
            quizId: expect.any(Number),
        });
    });

    // A valid user can create a multiple unique quizzes
    // Functions are expected to return unique quizIds
    test('Valid user successfully creates more than one quiz that each have unique quizIds', () => {
        const user = adminAuthRegister(userEmail, userPassword, nameFirst, nameLast);

        const quiz1 = adminQuizCreate(user.userId, validName, validDesc);
        const quiz2 = adminQuizCreate(user.userId, secondValidName, validDesc);

        expect(quiz1).toStrictEqual({
            quizId: expect.any(Number),
        });
        expect(quiz2).toStrictEqual({
            quizId: expect.any(Number),
        });

        expect(quiz1.quizId).not.toStrictEqual(quiz2.quizId);
    });
});

describe('Error test cases', () => {
    // Reset the state of the application before running tests according to spec
    beforeEach(() => {
        clear();
    });

    // Error handling UNAUTHORISED
    // i.e. Fails to create quiz with an invalid userId
    test('Invalid/non-existent user attempts to create a quiz', () => {
        const userInvalid = -1;
        const quiz = adminQuizCreate(userInvalid, validName, validDesc);

        expect(quiz).toStrictEqual({
            error: 'UNAUTHORISED',
            message: expect.any(String)
        });
    });

    // Error handling INVALID_QUIZ_NAME
    // i.e. Fails to create a quiz - name shorter than 3 characters
    test('User attempts to create a quiz with a name shorter than 3 characters', () => {
        const user = adminAuthRegister(userEmail, userPassword, nameFirst, nameLast);
        const quiz = adminQuizCreate(user.userId, shortName, validDesc);

        expect(quiz).toStrictEqual({
            error: 'INVALID_QUIZ_NAME',
            message: expect.any(String)
        });
    });

    // Error handling INVALID_QUIZ_NAME
    // i.e. Fails to create a quiz - name longer than 30 characters
    test('User attempts to create a quiz with a name longer than 30 characters', () => {
        const user = adminAuthRegister(userEmail, userPassword, nameFirst, nameLast);
        const quiz = adminQuizCreate(user.userId, longName, validDesc);

        expect(quiz).toStrictEqual({
            error: 'INVALID_QUIZ_NAME',
            message: expect.any(String)
        });
    });

    // Error handling INVALID_QUIZ_NAME
    // i.e. Fails to create a quiz - name contains invalid characters
    test('User attempts to create a quiz with a name that has invalid characters', () => {
        const user = adminAuthRegister(userEmail, userPassword, nameFirst, nameLast);
        const quiz = adminQuizCreate(user.userId, invalidCharacterName, validDesc);

        expect(quiz).toStrictEqual({
            error: 'INVALID_QUIZ_NAME',
            message: expect.any(String)
        });
    });

    // Error handling DUPLICATE_QUIZ_NAME
    // i.e. Fails to create a quiz with a name that another quiz already has
    test('User attempts to create a quiz with a duplicate name they used for a previously created quiz', () => {
        const user = adminAuthRegister(userEmail, userPassword, nameFirst, nameLast);

        adminQuizCreate(user.userId, validName, validDesc);
        const quiz = adminQuizCreate(user.userId, validName, validDesc);

        expect(quiz).toStrictEqual({
            error: 'DUPLICATE_QUIZ_NAME',
            message: expect.any(String)
        });
    });

    // Error handling INVALID_DESCRIPTION
    // i.e. Fails to create a quiz with a description longer than 100 characters
    test('User attempts to create a quiz with a description longer than 100 characters', () => {
        const user = adminAuthRegister(userEmail, userPassword, nameFirst, nameLast);
        const quiz = adminQuizCreate(user.userId, validName, tooManyCharacters);

        expect(quiz).toStrictEqual({
            error: 'INVALID_DESCRIPTION',
            message: expect.any(String)
        });
    });
});