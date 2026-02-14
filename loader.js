import path from "path"
import fs from 'fs';
/**
 * @class Loader
 * @classdesc An interface encapsulating common behaviour in the loading of data from remote and local databases.
 *
 * Implementors must implement the following functions:
 * - process_remote
 * - process_local
 * - process_old_version
 * - init_maps
 * 
 * And the following getters:
 * - remote_paths
 * - old_data_paths
 *
 * You can check each of the functions for the description and required behaviour, and also look at some of the implementations.
 */
class Loader {
    constructor(db_name, store_names, db_version) {
        this.db = null;
        this.in_progress = false;
        this.complete = false;
        this.reload = false;
        this.db_name = db_name;
        this.store_names = store_names;
        this.db_version = db_version
    }

    /**
     * Load data from remote DB (aka a big json file) and process it, populating the local DB in the process. Calls init_maps() on success.
     * Loading is complete after calling this function.
     */
    async load() {
        const data = await Loader.load_json(this.remote_paths, 'no-cache');
        return new Promise((resolve, reject) => {
            let tsx = this.write_transaction();
            this.process_remote(data, tsx, reject);
            tsx.oncomplete = () => {
                this.init_maps();
                this.complete = true;
                this.db.close();
                resolve();
            }
        });
    }

    /*
     * Load data from local DB (aka indexedDB) and process it. Calls init_maps() on success.
     * Loading is complete after calling this function.
     */
    load_local() {
        return new Promise((resolve, reject) => {
            let tsx = this.read_transaction();
            this.process_local(tsx, reject);
            tsx.oncomplete = () => {
                this.init_maps();
                this.complete = true;
                this.db.close();
                resolve();
            }
        });
    }

    /**
     * Load data of a provided version (aka a big json file) and process it. Calls init_maps() on success.
     * Loading is complete after calling this function.
     *
     * @param {string} version_str - a string corresponding to a wynncraft version. must be one of `wynn_version_names`.
     */
    async load_old_version(version_str) {
        let paths = this.old_data_paths;
        if (Array.isArray(paths)) {
            paths = paths.map(path => `data/versions/${version_str}/${path}`);
        } else {
            paths = `data/versions/${version_str}/${paths}`;
        }
        const data = await Loader.load_json(paths);
        this.in_progress = true;
        this.process_old_version(data);
        this.init_maps();
        this.complete = true;
    }

    /**
     * Load one or multiple json files from a given path.
     * the path provided does not need to end with `.json`.
     * Returns a promise that resolves to the parsed json files in the order provided
     * in paths.
     *
     * @param {string | string[]} paths - A string or an array of json file paths without the MIME type.
     * @param {string} [cache_mode='default'] - caching mode. one of the modes of the fetch cache option, see: https://developer.mozilla.org/en-US/docs/Web/API/Request/cache.          
     *
     * @returns Promise<JSON | JSON[]>
     */
    static async load_json(paths, cache_mode='default') {
        // const protocol = window.location.protocol;
        // const host = window.location.host;
        // const base_url = `${protocol}//${host}`
        const base_path = "."
        async function readJsonFile(filePath) {
            try {
                const absolutePath = path.resolve(base_path, `${filePath}.json`);  // Resolve to an absolute path
                const data = await fs.promises.readFile(absolutePath, 'utf8');  // Read file asynchronously
                return JSON.parse(data);  // Parse the JSON data
            } catch (err) {
                console.error(`Error reading file ${filePath}:`, err);
                throw err;  // Re-throw to allow handling outside this function
            }
        }
        if (typeof paths === "string") {
            // let url = `${base_url}/${paths}.json`;
            // return (await fetch(url, {cache: cache_mode})).json()
            return await readJsonFile(paths)
        } else if ([Symbol.iterator in paths]) {
            let promises = [];
            for (const path of paths) {
                // let url = `${base_url}/${path}.json`;
                // promises.push(await fetch(url, {cache: cache_mode}));
                promises.push(readJsonFile(path))
            }
            // return Promise.all(promises.map(promise => promise.json()));
            return Promise.all(promises);
        } else {
            throw new TypeError("`Argument` must be an iterable or string.")
        }
    }

    /**
     * Returns a read-only transaction into all stores of the database linked to this loader.
     */
    read_transaction() {
        return this.db.transaction(this.store_names, 'readonly');
    }

    /**
     * Returns a read-write transaction into all stores of the database linked to this loader.
     */
    write_transaction() {
        return this.db.transaction(this.store_names, 'readwrite');
    }


    /**
     * Initializes the loading procedure.
     * Upgrades the linked database in case of a version change, then reads the data into memory.
     */
    async load_init() {
        return 
    }

    /**
     * @abstract 
     * A getter returning the paths corresponding to the versioned data of the loader.
     * @returns {string | string[]}
     */
    get old_data_paths() {
        throw new Error(`Loader of ${this.db_name} does not implement the getter old_data_paths`);
    }

    /**
     * @abstract 
     * A method returning the paths corresponding to the versioned data of the loader.
     * @returns {string | string[]}
     */
    get remote_paths() {
        throw new Error(`Loader of ${this.db_name} does not implement the getter remote_paths`);
    }

    /**
     * @abstract 
     * A method for processing the payload returned remotely.
     * This method populates the local database with the remote data and loads it into memory.
     * Must be synchronous.
     *
     * @param {IDBTransaction} _tsx - a transaction to all the stores linked to this loader.
     * @param {any} _data - the data being processed.
     * @param {Promise.reject} _reject - the reject function of the promise this function is executing in.
     */
    process_remote(_data, _tsx, _reject) {
        throw new Error(`Loader of ${this.db_name} does not implement process_remote`);
    }

    /**
     * @abstract 
     * A method for processing the local user data.
     * This method loads the data from the local database into memory.
     * Must be synchronous.
     *
     * @param {IDBTransaction} _tsx - a transaction to all the stores linked to this loader.
     * @param {Promise.reject} _reject - the reject function of the promise this function is executing in.
     */
    process_local(_tsx, _reject) {
        throw new Error(`Loader of ${this.db_name} does not implement process_local`);
    }

    /**
     * @abstract 
     * A method for processing the returned versioned data.
     * This method loads the data into memory.
     * Must be synchronous.
     *
     * @param {IDBTransaction} _tsx - a transaction to all the stores linked to this loader.
     * @param {Promise.reject} _reject - the reject function of the promise this function is executing in.
     */
    process_old_version(_data) {
        throw new Error(`Loader of ${this.db_name} does not implement process_old_version`);
    }

    /**
     * @abstract 
     * This method operates on the in-memory data loaded by one of the processing functions
     * to initialize Wynnbuilder global maps that are used throughout the codebase.
     * Must be synchronous.
     *
     * @param {IDBTransaction} _tsx - a transaction to all the stores linked to this loader.
     * @param {Promise.reject} _reject - the reject function of the promise this function is executing in.
     */
    init_maps() {
        throw new Error(`Loader of ${this.db_name} does not implement init_maps`);
    }
}
export {Loader}