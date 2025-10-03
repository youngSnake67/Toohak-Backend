import {adminAuthRegister} from '../auth.js';
import {adminQuizCreate} from '../quiz.js';
import {clear} from '../other.js';

describe('Success test cases', () => {
    // Reset the state of the application before running tests according to spec
    beforeEach(() => {
        clear();
    });

    // A valid user can create a quiz with a valid name and description
    // Function is expected to return a unique quizId
    test('Valid user successfully creates a quiz with valid inputs', () => {
        const user = adminAuthRegister('z5476687@unsw.edu.au', 'Iamkimchhoeu123', 'Kim', 'Chhoeu');
        const quiz = adminQuizCreate(user.userId, 'Quiz number 1', 'My first quiz');

        expect(quiz).toStrictEqual({
            quizId: expect.any(Number),
        });
    });

    // A valid user can create a quiz of name that is exactly 3 characters
    // Function is expected to return a unique quizId
    test('Valid user successfully creates a quiz with a 3 character name', () => {
        const user = adminAuthRegister('z5476687@unsw.edu.au', 'Iamkimchhoeu123', 'Kim', 'Chhoeu');
        const quiz = adminQuizCreate(user.userId, 'Dog', 'Guess the dog breed');

        expect(quiz).toStrictEqual({
            quizId: expect.any(Number),
        });
    });

    // A valid user can create a quiz of name that is exactly 30 characters
    // Function is expected to return a unique quizId
    test('Valid user successfully creates a quiz with a 30 character name', () => {
        const user = adminAuthRegister('z5476687@unsw.edu.au', 'Iamkimchhoeu123', 'Kim', 'Chhoeu');
        const quiz = adminQuizCreate(user.userId, 'AQuizNameThatIs30CharactersLng', 'My name is 30 characters long');

        expect(quiz).toStrictEqual({
            quizId: expect.any(Number),
        });
    });

    // A valid user can create a quiz with an empty description
    // Function is expected to return a unique quizId
    test('Valid user successfully creates a quiz with an empty description', () => {
        const user = adminAuthRegister('z5476687@unsw.edu.au', 'Iamkimchhoeu123', 'Kim', 'Chhoeu');
        const quiz = adminQuizCreate(user.userId, 'Emptydesc', '');

        expect(quiz).toStrictEqual({
            quizId: expect.any(Number),
        });
    });

    // A valid user can create a quiz with a desciption that is exactly 100 characters long
    // Function is expected to return a unique quizId
    test('Valid user successfully creates a quiz with a 100 character long description', () => {
        const user = adminAuthRegister('z5476687@unsw.edu.au', 'Iamkimchhoeu123', 'Kim', 'Chhoeu');
        const quiz = adminQuizCreate(user.userId, 'Longdesc', 'a'.repeat(100));

        expect(quiz).toStrictEqual({
            quizId: expect.any(Number),
        });
    });

    // A valid user can create a multiple unique quizzes
    // Functions are expected to return unique quizIds
    test('Valid user successfully creates more than one quiz that each have unique quizIds', () => {
        const user = adminAuthRegister('z5476687@unsw.edu.au', 'Iamkimchhoeu123', 'Kim', 'Chhoeu');

        const quiz1 = adminQuizCreate(user.userId, 'I am the first quiz', 'No duplicates pls');
        const quiz2 = adminQuizCreate(user.userId, 'I am the second quiz', 'No duplicates pls');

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
        const quiz = adminQuizCreate(userInvalid, 'I am an error', 'some description');

        expect(quiz).toStrictEqual({
            error: 'UNAUTHORISED',
            message: expect.any(String)
        });
    });

    // Error handling INVALID_QUIZ_NAME
    // i.e. Fails to create a quiz - name shorter than 3 characters
    test('User attempts to create a quiz with a name shorter than 3 characters', () => {
        const user = adminAuthRegister('z5476687@unsw.edu.au', 'Iamkimchhoeu123', 'Kim', 'Chhoeu');
        const quiz = adminQuizCreate(user.userId, 'Hi', 'my name is too short');

        expect(quiz).toStrictEqual({
            error: 'INVALID_QUIZ_NAME',
            message: expect.any(String)
        });
    });

    // Error handling INVALID_QUIZ_NAME
    // i.e. Fails to create a quiz - name longer than 30 characters
    test('User attempts to create a quiz with a name longer than 30 characters', () => {
        const user = adminAuthRegister('z5476687@unsw.edu.au', 'Iamkimchhoeu123', 'Kim', 'Chhoeu');
        const quiz = adminQuizCreate(user.userId, 'Super long name longer than 30 characters', 'my name is too long');

        expect(quiz).toStrictEqual({
            error: 'INVALID_QUIZ_NAME',
            message: expect.any(String)
        });
    });

    // Error handling INVALID_QUIZ_NAME
    // i.e. Fails to create a quiz - name contains invalid characters
    test('User attempts to create a quiz with a name that has invalid characters', () => {
        const user = adminAuthRegister('z5476687@unsw.edu.au', 'Iamkimchhoeu123', 'Kim', 'Chhoeu');
        const quiz = adminQuizCreate(user.userId, 'Invalid@#@!', 'not alphanumeric or spaces only');

        expect(quiz).toStrictEqual({
            error: 'INVALID_QUIZ_NAME',
            message: expect.any(String)
        });
    });

    // Error handling DUPLICATE_QUIZ_NAME
    // i.e. Fails to create a quiz with a name that another quiz already has
    test('User attempts to create a quiz with a duplicate name they used for a previously created quiz', () => {
        const user = adminAuthRegister('z5476687@unsw.edu.au', 'Iamkimchhoeu123', 'Kim', 'Chhoeu');

        adminQuizCreate(user.userId, 'Duplicate', 'I am not unique');
        const quiz = adminQuizCreate(user.userId, 'Duplicate', 'I am also not unique');

        expect(quiz).toStrictEqual({
            error: 'DUPLICATE_QUIZ_NAME',
            message: expect.any(String)
        });
    });

    // Error handling INVALID_DESCRIPTION
    // i.e. Fails to create a quiz with a description longer than 100 characters
    test('User attempts to create a quiz with a description longer than 100 characters', () => {
        const user = adminAuthRegister('z5476687@unsw.edu.au', 'Iamkimchhoeu123', 'Kim', 'Chhoeu');
        const quiz = adminQuizCreate(user.userId, 'Descriptionlong', 'a'.repeat(101));

        expect(quiz).toStrictEqual({
            error: 'INVALID_DESCRIPTION',
            message: expect.any(String)
        });
    });
});