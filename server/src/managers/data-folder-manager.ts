/*
 * Irakur - Learn languages through immersion
 * Copyright (C) Ander Aginaga San Sebastián (a.k.a Laquin)
 * Licensed under version 3 of the GNU Affero General Public License
 */

import fs from 'fs';
import path from 'path';

import { getEnvironmentVariable } from '../../../common/utils';

import { databaseManager } from '../database/database-manager';
import { pluginManager } from '../plugins/plugin-manager';

class DataFolderManager
{
	private static instance: DataFolderManager;

	private profileNames: string[] = [];

	private activeProfile: string | null = null;
	
	constructor()
	{
		if (DataFolderManager.instance)
		{
			return DataFolderManager.instance;
		}
		
		this.readDataFolder();

		if (this.profileNames.length === 0)
		{
			this.createProfile('User 1');
			this.setActiveProfile('User 1');
		}
		else if (this.profileNames.length === 1)
		{
			this.setActiveProfile(this.profileNames[0]);
		}

		DataFolderManager.instance = this;
	}

	readDataFolder(): void
	{
		const dataFolderPath: string = getEnvironmentVariable('DATA_FOLDER_PATH');
		if (!fs.existsSync(dataFolderPath))
		{
			fs.mkdirSync(dataFolderPath, { recursive: true });
		}

		console.log('Data folder path: ' + dataFolderPath);

		const profilesFolderPath: string = path.join(dataFolderPath, 'profiles');
		if (!fs.existsSync(profilesFolderPath))
		{
			fs.mkdirSync(profilesFolderPath, { recursive: true });
		}

		this.profileNames = fs.readdirSync(profilesFolderPath, { withFileTypes: true })
			.filter((dirent: fs.Dirent) => dirent.isDirectory())
			.map((dirent: fs.Dirent) => dirent.name);

		const pluginsFolderPath: string = path.join(dataFolderPath, 'plugins');
		if (!fs.existsSync(pluginsFolderPath))
		{
			this.initializePluginFolder(pluginsFolderPath);
		}

		const pluginNames: string[] = fs.readdirSync(pluginsFolderPath, { withFileTypes: true })
			.filter((dirent: fs.Dirent) => dirent.isDirectory())
			.map((dirent: fs.Dirent) => path.join(pluginsFolderPath, dirent.name));

		pluginManager.loadPlugins(pluginNames)
			.then(
				() => pluginManager.startPlugins().then(
					() => pluginManager.prepare()
				)
			);
	}

	private initializePluginFolder(pluginsFolderPath: string): void
	{
		fs.mkdirSync(pluginsFolderPath, { recursive: true });

		const defaultPluginsFolderPath: string = path.join(__dirname, '..', 'plugins', 'default-plugins');
		
		fs.cpSync(defaultPluginsFolderPath, pluginsFolderPath, { recursive: true });
	}

	createProfile(name: string): void
	{
		const profilePath: string = path.join(getEnvironmentVariable('DATA_FOLDER_PATH'), 'profiles', name);
		if (fs.existsSync(profilePath))
		{
			throw new Error('Profile ' + name + ' already exists');
		}

		fs.mkdirSync(profilePath);

		this.profileNames.push(name);
	}

	getProfileNames(): string[]
	{
		return this.profileNames;
	}

	renameProfile(oldName: string, newName: string): void
	{
		const oldPath: string = path.join(getEnvironmentVariable('DATA_FOLDER_PATH'), 'profiles', oldName);
		const newPath: string = path.join(getEnvironmentVariable('DATA_FOLDER_PATH'), 'profiles', newName);
		fs.renameSync(oldPath, newPath);

		this.profileNames = this.profileNames.map((name: string) => name === oldName ? newName : name);
	}

	getActiveProfile(): string | null
	{
		return this.activeProfile;
	}

	setActiveProfile(profileName: string | null): void
	{
		if (profileName === null)
		{
			databaseManager.closeDatabase();
			this.activeProfile = null;
			return;
		}
		else if (!this.profileNames.includes(profileName))
		{
			throw new Error('Profile ' + profileName + ' does not exist');
		}
		this.activeProfile = profileName;

		this.manageBackups();

		databaseManager.openDatabase(
			path.join(getEnvironmentVariable('DATA_FOLDER_PATH'), 'profiles', profileName, 'database.db')
		);
	}

	manageBackups(): void
	{
		if (!this.activeProfile)
		{
			throw new Error('Active profile not set');
		}

		const backupsPath: string = path.join(getEnvironmentVariable('DATA_FOLDER_PATH'), 'profiles', this.activeProfile, 'backups');
		if (!fs.existsSync(backupsPath))
		{
			fs.mkdirSync(backupsPath);
		}

		const today: Date = new Date();
		const todayBackupPath: string = path.join(
			backupsPath,
			'backup-'
				+ today.getFullYear().toString()
				+ ((today.getMonth() + 1) < 10 ? '0' : '')
				+ (today.getMonth() + 1).toString()
				+ ((today.getDate() + 1) < 10 ? '0' : '')
				+ today.getDate().toString()
				+ '.db.back'
		);

		if (fs.existsSync(todayBackupPath))
		{
			return;
		}

		const regex = /^backup-(\d{4})(\d{2})(\d{2})\.db\.back$/;

		function isDateValid(year: number, month: number, day: number): boolean
		{
			const date = new Date(year, month - 1, day);
			return (
				date.getFullYear() === year
					&& (date.getMonth() + 1) === month
					&& date.getDate() === day
					&& date.getTime() < today.getTime()
			);
		}

		let matchingFiles = fs.readdirSync(backupsPath, { withFileTypes: true })
			.filter((dirent: fs.Dirent) => (!dirent.isDirectory()))
			.map(
				(dirent: fs.Dirent) => {
					const match = dirent.name.match(regex);
					if (match === null || match === undefined || match.length < 4)
					{
						return null;
					}
					const year: number = parseInt(match[1]);
					const month: number = parseInt(match[2]);
					const day: number = parseInt(match[3]);

					if (!isDateValid(year, month, day))
					{
						return null;
					}

					const date = new Date(year, month - 1, day);

					return { dirent, date };
				}
			)
			.filter(item => item !== null)
			.sort((a, b) => a!.date.getTime() - b!.date.getTime());

		for (let i = 0; i < (matchingFiles.length - 6); ++i)
		{
			fs.unlinkSync(path.join(matchingFiles[i]!.dirent.parentPath, matchingFiles[i]!.dirent.name));
		}

		const databasePath = path.join(getEnvironmentVariable('DATA_FOLDER_PATH'), 'profiles', this.activeProfile, 'database.db');

		if (fs.existsSync(databasePath))
		{
			fs.copyFileSync(
				databasePath,
				todayBackupPath
			);
		}
	}

	deleteProfile(profileName: string): void
	{
		if (profileName === this.activeProfile)
		{
			databaseManager.closeDatabase();
		}

		const profilePath: string = path.join(getEnvironmentVariable('DATA_FOLDER_PATH'), 'profiles', profileName);
		fs.rmSync(profilePath, { recursive: true, force: true });

		this.profileNames = this.profileNames.filter((name: string) => name !== profileName);

		if (this.profileNames.length === 0)
		{
			this.createProfile('User 1');
			this.setActiveProfile('User 1');
		}
		else if (this.profileNames.length === 1)
		{
			this.setActiveProfile(this.profileNames[0]);
		}
		else if (profileName === this.activeProfile)
		{
			this.activeProfile = null;
		}
	}
}

const dataFolderManager: DataFolderManager = new DataFolderManager();

export { dataFolderManager };
