import { adminQuizList, adminQuizRemove } from "../quiz.js"
import { adminAuthRegister } from "../auth.js"
import { clear } from "../other.js"

const validEmail = 'funky.email@gmail.com';
const emptyEmail = 'cool.email@gmail.com';
const validPassword = '123';
const validUserName = 'Yuva';
const validUserLastName = 'N';

const quizName = 'Yuva quiz';
const quizName2 = 'Yuva quiz2';
const validDescription = 'a very nice description';
const nonExistentUserId = 1231231324;


describe('Tests for adminQuizList', () => {
    let newUserId, newQuizId, secondQuizId, emptyUserId;
    beforeEach(() => {
        clear();
        newUserId = adminAuthRegister(
            validEmail, 
            validPassword, 
            validUserName, 
            validUserLastName
        ).userId;
        newQuizId = adminQuizCreate(
            newUserId, 
            quizName,
            validDescription
        ).quizId;

        secondQuizId = adminQuizCreate(
            newUserId, 
            quizName2,
            validDescription
        ).quizId;
        emptyUserId = adminAuthRegister(
            emptyEmail, 
            validPassword, 
            validUserName, 
            validUserLastName
        ).userId;
    });
    
    describe('Success tests', () => {
         
        test('No quizzes currently', () => {
            expect(adminQuizList(emptyUserId)).toStrictEqual({quizzes: []});
        });
        test('Yuva has 2 quizzes', () => {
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

        test('1 quiz removed', () => {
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

        test('The objects are not modified after listing', () => {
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
        test('Invalid user ID', () => {
            expect(adminQuizList(nonExistentUserId)).toStrictEqual({
                error: 'UNAUTHORISED', 
                message: expect.any(String)
            });
        });
    });
});
