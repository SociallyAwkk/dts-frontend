import * as path from 'path';

import { HTTPError } from './HttpError';
import { Nunjucks } from './modules/nunjucks';

import * as bodyParser from 'body-parser';
import cookieParser from 'cookie-parser';
import express from 'express';
import { glob } from 'glob';
import favicon from 'serve-favicon';

const { setupDev } = require('./development');

const env = process.env.NODE_ENV || 'development';
const developmentMode = env === 'development';
const routesDir = path.join(__dirname, 'routes');

export const app = express();
app.locals.ENV = env;

new Nunjucks(developmentMode).enableFor(app);

app.use(favicon(path.join(__dirname, '/public/assets/images/favicon.ico')));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-cache, max-age=0, must-revalidate, no-store');
  next();
});

glob
  .sync('**/*.+(ts|js)', {
    cwd: routesDir,
    absolute: true,
    windowsPathsNoEscape: true,
  })
  .map(filename => require(filename))
  .forEach(route => route.default(app));

setupDev(app, developmentMode);

app.use((_req, res) => {
  res.status(404);
  res.render('not-found', {
    message: 'The page you were looking for could not be found.',
  });
});

// error handler
app.use((err: HTTPError, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  void next;
  console.error(err);
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = env === 'development' ? err : {};
  res.status(err.status || 500);

  if (err.status === 404) {
    res.render('not-found', {
      message: err.message,
    });
    return;
  }

  res.render('error', {
    message: err.message,
  });
});
