/*
 * Irakur - Learn languages through immersion
 * Copyright (C) Ander Aginaga San Sebastián (a.k.a Laquin)
 * Licensed under version 3 of the GNU Affero General Public License
 */

import { Link } from 'react-router-dom';
import * as smalltalk from 'smalltalk';

import { Text } from '@common/types';
import { backendConnector } from '../../backend-connector';

const TextCard = ({ text }: { text: Text }): JSX.Element => {
	const handleDelete = async (): Promise<void> => {
		try
		{
			await smalltalk.confirm(
				"Delete text",
				"Do you really want to delete text '" + text.title
					+ "' (ID: " + text.id + ")?"
			);
			const wasDeleted: boolean = await backendConnector.deleteText(text.id);
			if (wasDeleted)
			{
				window.location.reload();
			}
		}
		catch (error)
		{
			// Cancel / Close button
		}
	};

	return (
		<div>
			<p>Title: {text.title}</p>
			<p>ID: {text.id}</p>
			<p>Language: {text.languageId}</p>
			<Link to={`/texts/edit/${text.id}`}>Edit</Link>
			&nbsp;&nbsp;&nbsp;&nbsp;
			<Link to={`/texts/read/${text.id}`}>Read</Link>
			&nbsp;&nbsp;&nbsp;&nbsp;
			<button onClick={handleDelete}>Delete</button>
		</div>
	);
};

export { TextCard };
