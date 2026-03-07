/*
 * Irakur - Learn languages through immersion
 * Copyright (C) Ander Aginaga San Sebastián (a.k.a Laquin)
 * Licensed under version 3 of the GNU Affero General Public License
 */

import cors from 'cors';
import express from 'express';
import morgan from 'morgan';
import os from 'os';
import path from 'path';

process.env.DATA_FOLDER_PATH = (os.platform() === 'win32')
	? path.join(os.homedir(), 'AppData', 'Local', 'irakur')
	: path.join(os.homedir(), '.config', 'irakur')

import { router } from './routers/api-router';

const app: express.Application = express();
app.use(cors());

// Settings
app.set('port', process.env.PORT || 5000);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middlewares
app.use(morgan('dev'));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: false }));

// Routes
app.use('/api', router);
app.use(
	'/status',
	(req: express.Request, res: express.Response) => {
		res.sendStatus(200);
	}
);

app.listen(
	app.get('port'),
	(): void => {
		console.log('Server on port', app.get('port'));
	}
);
