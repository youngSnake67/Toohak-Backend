import express, { json, Request, Response } from 'express';
import { echo } from './newecho';
import morgan from 'morgan';
import config from './config.json';
import cors from 'cors';
import YAML from 'yaml';
import sui from 'swagger-ui-express';
import fs from 'fs';
import path from 'path';
import process from 'process';
import { getUserIdFromSession } from './sessions';
import { adminQuizNameUpdate, adminQuizCreate, adminQuizInfo, adminQuizList, adminQuizRemove } from './quiz';
import { adminAuthRegister } from './auth';
import { clear } from './other';
import { ErrorObject

 } from './interfaces';
// Set up web app
const app = express();

// Use middleware that allows us to access the JSON body of requests
app.use(json());
// Use middleware that allows for access from other domains
app.use(cors());
// for logging errors (print to terminal)
app.use(morgan('dev'));

// for producing the docs that define the API
const file = fs.readFileSync(path.join(process.cwd(), 'swagger.yaml'), 'utf8');
app.get('/', (req: Request, res: Response) => res.redirect('/docs'));
app.use(
  '/docs',
  sui.serve,
  sui.setup(YAML.parse(file),
    { swaggerOptions: { docExpansion: config.expandDocs ? 'full' : 'list' } }
  ));

const PORT: number = parseInt(process.env.PORT || config.port);
const HOST: string = process.env.IP || '127.0.0.1';

// ====================================================================
//  ================= WORK IS DONE BELOW THIS LINE ===================
// ====================================================================
/** 
 * route: DELETE /v1/clear
 * description: Deletes all give information in the system
*/
app.delete('/v1/clear', (req: Request, res: Response) => {
  const result = clear(); // call your logic function
 
  return res.status(200).json(result);
});

app.get('/v1/admin/quiz/list', (req: Request, res: Response) => {
  const session = req.header('session');
  if (!session) {
    return;
  }  
  // obtain the userId from the session
  const userId = getUserIdFromSession(session);

  
  if (userId === null) {
    // an invalid session is a 401 error
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Invalid session'
    })
  };

  // call adminQuizRemove
  const result = adminQuizList(userId);

  // return success status
  return res.status(200).json(result);
});

/**
 * Route: DELETE /v1/admin/quiz/:quizid
 * Description: deletes a quiz from a given user's set of quizzes.
 */
app.delete('/v1/admin/quiz/:quizId', (req: Request, res: Response) => {
  const session = req.header('session');
  if (!session) {
    return;
  }

  // obtain the userId from the session
  const userId = getUserIdFromSession(session);

  if (userId === null) {
    // an invalid session is a 401 error
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Invalid session'
    })
  }

  // convert the parameter quizId to an integer
  const quizId = parseInt(req.params.quizId);

  // call adminQuizRemove
  const result = adminQuizRemove(userId, quizId);

  // if there is an input issue such as invalid quizId 
  if ('error' in result) {
    if (result.error === 'INVALID_QUIZ_ID') {
      return res.status(403).json(result);
    }
    return res.status(400).json(result);
  }

  // return success status
  return res.status(200).json(result);
});

app.post('/v1/admin/quiz', (req: Request, res: Response) => {
  // Set variables based on given request
  const session = req.header('session');
  const { name, description } = req.body;

  // Check for missing or invalid session
  if (!session || !getUserIdFromSession(session)) {
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Session is empty or invalid'
    });
  }

  // Get userId parameter using session
  const userId = getUserIdFromSession(session) as number;

  // Call adminQuizCreate for main functionality
  const quizCreate = adminQuizCreate(userId, name, description);

  // Error handling if updatePassword fails
  if ('error' in quizCreate) {
    // 401 for UNAUTHORISED error
    if (quizCreate.error === 'UNAUTHORISED') {
      return res.status(401).json(quizCreate);
    }
    return res.status(400).json(quizCreate);
  }

  // Success case
  return res.status(200).json(quizCreate);
});


// Retrieves detailed info for a quiz by ID, requiring a valid admin session.
app.get('/v1/admin/quiz/:quizid', (req: Request, res: Response) => {
  const session = req.header('session');
  const quizId = Number(req.params.quizid);

  // Check for missing or invalid session
  if (!session || !getUserIdFromSession(session)) {
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Session is empty or invalid'
    });
  }

  const userId = getUserIdFromSession(session)!;

  // Call adminQuizInfo from quiz.ts
  const quizInfo = adminQuizInfo(userId, quizId);

  if ('error' in quizInfo) {
    // 403 if invalid quiz or belongs to another user
    if (quizInfo.error === 'INVALID_QUIZ_ID') {
      return res.status(403).json(quizInfo);
    }
    return res.status(400).json(quizInfo);
  }

  // Success
  return res.status(200).json(quizInfo);
});



app.post('/v1/admin/auth/register', (req: Request, res: Response) => {
  const { email, password, nameFirst, nameLast } = req.body;
  const result = adminAuthRegister(email, password, nameFirst, nameLast);

  if ('error' in result) {
    return res.status(400).json(result as ErrorObject);
  }

  return res.status(200).json({ session: result.session });
});

// the route for adminQuizNameUpdate
app.put('/v1/admin/quiz/:quizid/name', (req: Request, res: Response) => {
  const session = req.header('session');
  if (!session) {
    return;
  }  

  // obtain the userId from the session
  const userId = getUserIdFromSession(session);

  
  if (userId === null) {
    // an invalid session is a 401 error
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Invalid session'
    })
  };

  // call adminQuizNameUpdate
  const { name } = req.body;
  const quizId = parseInt(req.params.quizid);
  const result = adminQuizNameUpdate(userId, quizId, name);
  
  // if it results in an error
  if ('error' in result) {
    if (result.error === 'INVALID_QUIZ_ID') {
      return res.status(403).json(result);
    } else if (result.error === 'DUPLICATE_QUIZ_NAME') {
      return res.status(403).json(result);
    }
    return res.status(400).json(result);
  }

  // return success status
  return res.status(200).json(result);
});

// Example get request
app.get('/echo', (req: Request, res: Response) => {
  const result = echo(req.query.echo as string);

  if ('error' in result && result.error === 'INVALID_ECHO') {
    return res.status(400).json(result);
  }

  return res.json(result);
});

// ====================================================================
//  ================= WORK IS DONE ABOVE THIS LINE ===================
// ====================================================================

app.use((req: Request, res: Response) => {
  const message = `
    Route not found - This could be because:
      0. You have defined routes below (not above) this middleware in server.ts
      1. You have not implemented the route ${req.method} ${req.path}
      2. There is a typo in either your test or server, e.g. /posts/list in one
         and, incorrectly, /post/list in the other
      3. You are using 'npm start' (instead of 'npm run dev') to start your server and
         have forgotten to manually restart to load the new changes
      4. You've forgotten a leading slash (/), e.g. you have posts/list instead
         of /posts/list in your server.ts or test file
  `;

  res.status(404).json({ error: 'ROUTE_NOT_FOUND', message });
});

// start server
const server = app.listen(PORT, HOST, () => {
  // DO NOT CHANGE THIS LINE
  console.log(`⚡️ Server started on port ${PORT} at ${HOST}`);
});

// For coverage, handle Ctrl+C gracefully
process.on('SIGINT', () => {
  server.close(() => {
    console.log('Shutting down server gracefully.');
    process.exit();
  });
});
