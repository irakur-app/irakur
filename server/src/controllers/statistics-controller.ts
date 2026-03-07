/*
 * Irakur - Learn languages through immersion
 * Copyright (C) Ander Aginaga San Sebastián (a.k.a Laquin)
 * Licensed under version 3 of the GNU Affero General Public License
 */

import { databaseManager } from "../database/database-manager";
import { queries } from "../database/queries";

class StatisticsController
{
	getWordsImprovedCount(languageId: number): {wordsImprovedCount: number}
	{
		return {
			wordsImprovedCount: databaseManager.getFirstRow(
				queries.getWordsImprovedCount, { languageId }
			).wordsImprovedCount
		};
	}
}

export { StatisticsController };
