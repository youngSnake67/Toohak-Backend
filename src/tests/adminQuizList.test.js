import { adminQuizList, adminQuizRemove } from "../quiz.js"
import { adminAuthRegister } from "../auth.js"
import { clear } from "../other.js"

const valid_email = 'funky.email@gmail.com';
const empty_email = 'cool.email@gmail.com';
const valid_password = '123';
const valid_user_name = 'Yuva';
const valid_user_lastname = 'N';

const quiz_name = 'Yuva quiz';
const quiz2_name = 'Yuva quiz2';
const valid_description = 'a very nice description';
const invalid_user_string = 'abcd';
const invalid_user_number = 1231231324;


describe('Tests for adminQuizList', () => {
    let new_user_ID, new_quiz_ID, second_quiz_ID, empty_user_ID;
    describe('Success tests', () => {
        beforeEach(() => {
            clear();
            new_user_ID = adminAuthRegister(
                valid_email, 
                valid_password, 
                valid_user_name, 
                valid_user_lastname
            );
            new_quiz_ID = adminQuizCreate(
                new_user_ID, 
                quiz_name,
                valid_description
            );

            second_quiz_ID = adminQuizCreate(
                new_user_ID, 
                quiz2_name,
                valid_description
            );
            empty_user_ID = adminAuthRegister(
                empty_email, 
                valid_password, 
                valid_user_name, 
                valid_user_lastname
            );
        }); 
        test('No quizzes currently', () => {
            expect(adminQuizList(empty_user_ID)).toStrictEqual({quizzes: []});
        });
        test('Yuva has 2 quizzes', () => {
            expect(adminQuizList(new_user_ID)).toStrictEqual(
                {   quizzes: 
                    [
                        {
                            quizId: new_quiz_ID,
                            name: 'Yuva quiz'
                        },
                        {
                            quizId: second_quiz_ID,
                            name: 'Yuva quiz2'
                        }

                    ]
                }
            );
        });

        test('1 quiz removed', () => {
            adminQuizRemove(new_user_ID, second_quiz_ID);
            expect(adminQuizList(new_user_ID)).toStrictEqual(
                {   quizzes: 
                    [
                        {
                            quizId: new_quiz_ID,
                            name: 'Yuva quiz'
                        }
                    ]
                }
            );
        });
    })

    describe('Failure tests', () => {
        test('Invalid user ID inputs', () => {
            expect(adminQuizList(invalid_user_string)).toStrictEqual({
                error: 'INVALID_USER_ID', 
                message: expect.any(String)
            });
            expect(adminQuizList(invalid_user_number)).toStrictEqual({
                error: 'INVALID_USER_ID', 
                message: expect.any(String)
            });
        });
        
        test('The objects are not modified after listing', () => {
            expect(adminQuizList(new_user_ID)).toStrictEqual(
                {   quizzes: 
                    [
                        {
                            quizId: new_quiz_ID,
                            name: 'Yuva quiz'
                        },
                        {
                            quizId: second_quiz_ID,
                            name: 'Yuva quiz2'
                        }

                    ]
                }
            );
            expect(adminQuizList(new_user_ID)).toStrictEqual(
                {   quizzes: 
                    [
                        {
                            quizId: new_quiz_ID,
                            name: 'Yuva quiz'
                        },
                        {
                            quizId: second_quiz_ID,
                            name: 'Yuva quiz2'
                        }

                    ]
                }
            );
        });
    })
});
