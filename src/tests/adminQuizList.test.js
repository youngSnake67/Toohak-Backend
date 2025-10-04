import { adminQuizList, adminQuizRemove, adminQuizCreate} from "../quiz.js"
import { adminAuthRegister } from "../auth.js"
import { clear } from "../other.js"

const VALID_EMAIL = 'funky.email@gmail.com';
const EMPTY_EMAIL = 'cool.email@gmail.com';
const VALID_PASSWORD = 'averyvalidpassword3';
const VALID_USER_NAME = 'Yuva';
const VALID_USER_LAST_NAME = 'Nagia';

const QUIZ_NAME = 'Yuva quiz';
const QUIZ_NAME2 = 'Yuva quiz2';
const VALID_DESCRIPTION = 'a very nice description';
const NON_EXISTENT_USER_ID = 1231231324;


describe('Tests for adminQuizList', () => {
    let newUserId, newQuizId, secondQuizId, emptyUserId;

    // define the data which will be reset for each test
    beforeEach(() => {
        clear();
        newUserId = adminAuthRegister(
            VALID_EMAIL, 
            VALID_PASSWORD, 
            VALID_USER_NAME, 
            VALID_USER_LAST_NAME
        ).userId;
        newQuizId = adminQuizCreate(
            newUserId, 
            QUIZ_NAME,
            VALID_DESCRIPTION
        ).quizId;

        secondQuizId = adminQuizCreate(
            newUserId, 
            QUIZ_NAME2,
            VALID_DESCRIPTION
        ).quizId;
        emptyUserId = adminAuthRegister(
            EMPTY_EMAIL, 
            VALID_PASSWORD, 
            VALID_USER_NAME, 
            VALID_USER_LAST_NAME
        ).userId;

        // newUserId has quizzes: newQuizId, secondQuizId
        // emptyUserId has no quizzes.
    });
    
    describe('Success tests', () => {
        
        // checks that the function returns an object with an empty list if there are no quizzes
        test('No quizzes currently', () => {
            expect(adminQuizList(emptyUserId)).toStrictEqual({quizzes: []});
        });

        // checks that that the quizzes are properly listed 
        test('This user has 2 quizzes, so quiz list lists 2 quizzes in order', () => {
            expect(adminQuizList(newUserId)).toStrictEqual(
                {   quizzes: 
                    [
                        {
                            quizId: newQuizId,
                            name: 'Yuva quiz'
                        },
                        {
                            quizId: secondQuizId,
                            name: 'Yuva quiz2'
                        }

                    ]
                }
            );
        });

        // checks that the quizzes are properly listed after modification
        test('second quiz removed', () => {
            adminQuizRemove(newUserId, secondQuizId);
            expect(adminQuizList(newUserId)).toStrictEqual(
                {   quizzes: 
                    [
                        {
                            quizId: newQuizId,
                            name: 'Yuva quiz'
                        }
                    ]
                }
            );
        });

        // checks that calling adminQuizList doesn't modify the data
        test('The objects are not modified after calling adminQuizList', () => {
            expect(adminQuizList(newUserId)).toStrictEqual(
                {   quizzes: 
                    [
                        {
                            quizId: newQuizId,
                            name: 'Yuva quiz'
                        },
                        {
                            quizId: secondQuizId,
                            name: 'Yuva quiz2'
                        }

                    ]
                }
            );
            // check that the data hasn't changed
            expect(adminQuizList(newUserId)).toStrictEqual(
                {   quizzes: 
                    [
                        {
                            quizId: newQuizId,
                            name: 'Yuva quiz'
                        },
                        {
                            quizId: secondQuizId,
                            name: 'Yuva quiz2'
                        }

                    ]
                }
            );
        });
    })

    describe('Failure tests', () => {
        // check that an error is returned if the userId cannot be found
        test('Invalid user ID', () => {
            expect(adminQuizList(NON_EXISTENT_USER_ID)).toStrictEqual({
                error: 'UNAUTHORISED', 
                message: expect.any(String)
            });
        });
    });
});
