# Iteration 2 Reflection
Note: you may refer to your group contract during this reflection. It is natural to add/remove/edit requirements as you progress through the project.

| zID      | Name           |
| -------- | -------------- |
| z5687311 | Albert Luu     |
| z5691603 | Bryan Wen      |
| z5687086 | Yuva Potharaju |
| z5594472 | Mahd Zahid     |
| z5687139 | Hoang Lan Vu   |


## Who worked on which features this iteration?
Iteration 1 -> Iteration 2 routes
* POST /v1/admin/auth/register: Mahd
* POST /v1/admin/auth/login: Yuva
* GET /v1/admin/user/details: Lan 
* PUT /v1/admin/user/details: Yuva
* GET /v1/admin/quiz/list: Bryan
* POST /v1/admin/quiz: Albert
* DELETE /v1/admin/quiz/{quizid}: Bryan
* GET /v1/admin/quiz/{quizid}: Mahd
* PUT /v1/admin/quiz/{quizid}/name: Bryan 
* PUT /v1/admin/quiz/{quizid}/description: Lan
* DELETE /v1/clear: Yuva
* PUT /v1/admin/user/password: Albert

New Iteration 2 routes
* POST /v2/admin/auth/logout: Yuva
* PUT /v1/admin/quiz/{quizid}/thumbnail: Albert
* POST /v1/admin/quiz/{quizid}/question: Lan
* PUT /v1/admin/quiz/{quizid}/question/{questionid}: Mahd
* DELETE /v1/admin/quiz/{quizid}/question/{questionid}: Bryan


## What went well for your group this iteration?
We finished our working routes, ready for the 1st/2nd preview and got the 90-100 range. Everyone moved their issues through the issue board correctly and consistently.
Everyone attended all meetings and replied to all standups consistently (minus some sick times).
No one merged another person's branch.
Followed up closely on tutor's feedback from iteration 0 and 1.

## What didn't go well for your group this iteration?
Following the swagger.yaml file closely (but not really the worst, it's just hard to read sometimes). This led to us misnaming variables and parameters.
We didn't know we could test our backend server with a frontend to test it.

## What could you do better next iteration?
Test the backend server with the frontend server. Be more mindful of the variables names used in swagger.yaml file.