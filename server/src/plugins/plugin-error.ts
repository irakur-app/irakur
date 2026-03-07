/*
 * Irakur - Learn languages through immersion
 * Copyright (C) Ander Aginaga San Sebastián (a.k.a Laquin)
 * Licensed under version 3 of the GNU Affero General Public License
 */

class PluginError extends Error
{
    constructor(moduleId: string, errorMessage: string) {
        super("Plugin module " + moduleId + " threw the following error: " + errorMessage);

        Object.setPrototypeOf(this, PluginError.prototype);
    }
}

export { PluginError };
