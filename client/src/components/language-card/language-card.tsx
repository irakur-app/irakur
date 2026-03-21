/*
 * Irakur - Learn languages through immersion
 * Copyright (C) Ander Aginaga San Sebastián (a.k.a Laquin)
 * Licensed under version 3 of the GNU Affero General Public License
 */

import { Link } from 'react-router-dom';
import * as smalltalk from 'smalltalk';

import { Language } from '@common/types';
import { backendConnector } from '../../backend-connector';

const LanguageCard = ({ language }: { language: Language }): JSX.Element => {
	const handleDelete = async (): Promise<void> => {
		try
		{
			const enteredText: string | null = await smalltalk.prompt(
				"Delete language",
				"Do you really want to delete language '" + language.name
					+ "' (ID: " + language.id + ")?\n"
					+ "*It will permanently delete all texts and all words associated with it*.\nType 'DELETE' to confirm."
			);
			if (enteredText?.toLowerCase() !== "delete")
			{
				await smalltalk.alert("Deletion canceled", "Deletion canceled. Incorrect confirmation text.");
				return;
			}
			const wasDeleted: boolean = await backendConnector.deleteLanguage(language.id);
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
			<p>Name: {language.name}</p>
			<p>ID: {language.id}</p>
			<Link to={`/languages/edit/${language.id}`}>Edit</Link>
			<button onClick={handleDelete}>Delete</button>
		</div>
	);
};

export { LanguageCard };
