import { Base64, BitVector, BitVectorCursor } from "./utils.js";
import { load_encoding_constants, getDEC, getENC , item_loader } from "./load_item.js";
import { decodePowderIdx, powderNames, POWDER_TIERS } from "./powders.js";
import { wep_to_class } from "./build_utils.js";
import { decodeCraft } from "./craft.js";
import {decodeCustom} from "./custom.js"
import { ingredient_loader } from "./load_ing.js";
import assert from 'assert'
const { default: data } = await import("./data/items_compress.json", {
  with: {
    type: "json",
  },
});
const { default: ing_data } = await import("./data/ingreds_compress.json", {
  with: {
    type: "json",
  },
});
const { default: recipe_data } = await import("./data/recipes_compress.json", {
  with: {
    type: "json",
  },
});
function getItemNameFromID(id) { 
    return item_loader.getIdMap().get(id); 
}
// import data from './hppeng-wynn.github.io/items_compress.json' assert { type: 'json' };
// const data = require('./hppeng-wynn.github.io/items_compress.json')
// item_loader.load_init()
// item_loader.init_maps()
// const {Base64} = require("./utils.js")
// const {Base64, BitVector, BitVectorCursor} = pkg
// item_loader.process_remote(data)
// item_loader.init_maps()
let DEC = null
let shared_url = null;
let ENC = null
const CUSTOM_STR_LENGTH_BITLEN = 12; 
let LAST_LEGACY_VERSION = 18
const powderables = new Map([0, 1, 2, 3, 8].map((x, i) => [x, i]));

/**
 * Decode the header portion of an encoded build.
 * @param {BitVectorCursor} cursor - a cursor into the BitVector representation of the build.
 * @returns {number}
 */
function decodeHeader(cursor) {
    const binaryFlag = cursor.advanceBy(6);
    return cursor.advanceBy(VERSION_BITLEN);
}
async function decodeHashLegacy(url_tag) {
    //default values
    let equipment = [null, null, null, null, null, null, null, null, null];
    let tomes = [null, null, null, null, null, null, null, null];
    let powdering = ["", "", "", "", ""];
    let info = url_tag.split("_");
    let version = info[0];
    // Whether skillpoints are manually updated. True if they should be set to something other than default values
    let skillpoints = [null, null, null, null, null];
    let level = 106;

    let version_number = parseInt(version);
    let data_str = info[1];

    if (version_number >= 8) {
        wynn_version_id = getDataVersionLegacy();
    } else {
        // Change the default to oldest. (A time before v8)
        wynn_version_id = 0;
    }

    // the deal with this is because old versions should default to 0 (oldest wynn item version), and v8+ defaults to latest.
    // its ugly... but i think this is the behavior we want...
    await loadOlderVersion();

    //equipment (items)
    // TODO: use filters
    if (version_number < 4) {
        let equipments = info[1];
        for (let i = 0; i < 9; ++i ) {
            let equipment_str = equipments.slice(i*3,i*3+3);
            equipment[i] = getItemNameFromID(Base64.toInt(equipment_str));
        }
        data_str = equipments.slice(27);
    }
    else if (version_number == 4) { 
        let info_str = data_str;
        let start_idx = 0;
        for (let i = 0; i < 9; ++i ) {
            if (info_str.charAt(start_idx) === "-") {
                equipment[i] = "CR-"+info_str.slice(start_idx+1, start_idx+18);
                start_idx += 18;
            }
            else {
                let equipment_str = info_str.slice(start_idx, start_idx+3);
                equipment[i] = getItemNameFromID(Base64.toInt(equipment_str));
                start_idx += 3;
            }
        }
        data_str = info_str.slice(start_idx);
    }
    else if (version_number <= 11) {
        let info_str = data_str;
        let start_idx = 0;
        for (let i = 0; i < 9; ++i ) {
            if (info_str.slice(start_idx,start_idx+3) === "CR-") {
                equipment[i] = info_str.slice(start_idx, start_idx+20);
                start_idx += 20;
            } else if (info_str.slice(start_idx+3,start_idx+6) === "CI-") {
                let len = Base64.toInt(info_str.slice(start_idx,start_idx+3));
                equipment[i] = info_str.slice(start_idx+3,start_idx+3+len);
                start_idx += (3+len);
            } else {
                let equipment_str = info_str.slice(start_idx, start_idx+3);
                equipment[i] = getItemNameFromID(Base64.toInt(equipment_str));
                start_idx += 3;
            }
        }
        data_str = info_str.slice(start_idx);
    }
 
    const item_type = item_loader.getItemMap().get(equipment[8]).type 
    const player_class = wep_to_class.get(item_type);
    
    return [...equipment, player_class, shared_url]
    //constant in all versions
}
async function handleLegacyHash(urlTag) {
    // Legacy versioning using search query "?v=XX" in the URL itself.
    // Grab the version of the data from the search parameter "?v=" in the URL
    wynn_version_id = getDataVersionLegacy();

    // wynn_version 18 is the last version that supports legacy encoding.
    return await decodeHashLegacy(urlTag);
}
function getDataVersionLegacy() {
    
    const urlObject = new URL(shared_url)
    // parse query parameters
    // https://stackoverflow.com/questions/901115/how-can-i-get-query-string-values-in-javascript
    const urlParams = new URLSearchParams(urlObject.search);
    const versionID = urlParams.get('v');
    let wynnVersion = parseInt(versionID); // Declared in load_item.js
    if (isNaN(wynnVersion) || wynnVersion > LAST_LEGACY_VERSION || wynnVersion < 0) {
        // TODO: maybe make the NAN try to use the human readable version?
        // NOTE: Failing silently... do we want to raise a loud error?
        // console.log("Explicit version not found or invalid, using latest version");
        wynnVersion = LAST_LEGACY_VERSION;
    }
    else {
        // console.log(`Build link for wynn version ${wynnVersion} (${wynn_version_names[wynnVersion]})`);
    }
    return wynnVersion;
}



/**
 * Decode the powders portion of an encoded build, for a given item.
 *
 * @param {BitVectorCursor} cursor - a cursor into the BitVector representation of the build.
 * @returns {number[]}
 *
 * TODO(@orgold): Refactor this code to not use 3 nested switch cases
 */
function decodePowders(cursor) {
    DEC = getDEC()
    // HAS_POWDERS flag is true, so we know there's at least 1 powder.
    let powders = [decodePowderIdx(cursor.advanceBy(DEC.POWDER_ID_BITLEN), DEC.POWDER_TIERS)];
    let prevPowder = powders[0];
    outer: while (true) {
        repeat: switch (cursor.advanceBy(DEC.POWDER_REPEAT_OP.BITLEN)) {
            // Repeat the previous powders
            case DEC.POWDER_REPEAT_OP.REPEAT: {
                powders.push(prevPowder);
                break;
            }
            // Don't repeat previous powder
            case DEC.POWDER_REPEAT_OP.NO_REPEAT: {
                switch (cursor.advanceBy(DEC.POWDER_REPEAT_TIER_OP.BITLEN)) {
                    // Decode a new powder
                    case DEC.POWDER_REPEAT_TIER_OP.REPEAT_TIER: {
                        const powderWrap = cursor.advanceBy(DEC.POWDER_WRAPPER_BITLEN);
                        const prevPowderElem = Math.floor(prevPowder / POWDER_TIERS); 
                        const prevPowderTier = prevPowder % POWDER_TIERS;
                        const newPowderElem = (prevPowderElem + powderWrap + 1) % DEC.POWDER_ELEMENTS.length;
                        const newPowder = newPowderElem * POWDER_TIERS + prevPowderTier;
                        powders.push(newPowder);
                        break repeat;
                    };
                    case DEC.POWDER_REPEAT_TIER_OP.CHANGE_POWDER: {
                        switch (cursor.advanceBy(DEC.POWDER_CHANGE_OP.BITLEN)) {
                            case DEC.POWDER_CHANGE_OP.NEW_POWDER: {
                                powders.push(decodePowderIdx(cursor.advanceBy(DEC.POWDER_ID_BITLEN), DEC.POWDER_TIERS));
                                break repeat;
                            }
                            // Stop decoding powders
                            case DEC.POWDER_CHANGE_OP.NEW_ITEM: break outer;

                        };
                    }
                }
                break;
            }
        }
        prevPowder = powders.at(-1);
    }
    powders = powders.map(x => powderNames.get(x)).join("")
    return powders;
}

/**
 *
 *
 * @param {BitVectorCursor} cursor - a cursor into the BitVector representation of the build.
 * @returns {[Array<Item | Cusotm | Craft>, number[]]}
 *
 * TODO(@orgold): Refactor this code to not use 3 nested switch cases
 */
function decodeEquipment(cursor) {
    const equipments = [];
    const powders = []
    // console.log("Decode Equpiment")
    // console.log(cursor)
    DEC = getDEC()
    // console.log("DEC")
    // console.log(DEC)
    for (let i = 0; i < DEC.EQUIPMENT_NUM; ++i) {
        const kind = cursor.advanceBy(DEC.EQUIPMENT_KIND.BITLEN);
        // console.log(cursor)
        // console.log(kind)
        // Decode equipment kind
        // DEC.EQUIPMENT_NUM
        switch (kind) {
            case DEC.EQUIPMENT_KIND.NORMAL: {
                // console.log("normal triggered")
                const id = cursor.advanceBy(DEC.ITEM_ID_BITLEN);
                if (id === 0) {
                    equipments.push(null);
                } else {
                    // idMap = getIdMap()
                    
                    
                    // console.log(item_loader)
                    equipments.push(item_loader.getIdMap().get(id - 1));
                }
                break;
            }
            case DEC.EQUIPMENT_KIND.CRAFTED: {
                let craft = decodeCraft({cursor: cursor});
                equipments.push(craft.hash); 
                break;
            }
            case DEC.EQUIPMENT_KIND.CUSTOM: {
                const customLengthBits = cursor.advanceBy(CUSTOM_STR_LENGTH_BITLEN) * 6;
                let custom = decodeCustom({cursor: cursor.spawn(customLengthBits)});
                equipments.push(custom.statMap.get("hash"));
                // Skip the length of the custom because we spawned a new cursor, so the original didn't mutate.
                cursor.skip(customLengthBits);
                break;
            }
        }

        // If applicable, decode the powders for the current item
        if (!powderables.has(i)) continue;
        if (cursor.advanceBy(DEC.EQUIPMENT_POWDERS_FLAG.BITLEN) === DEC.EQUIPMENT_POWDERS_FLAG.HAS_POWDERS) {
            powders.push(decodePowders(cursor));
        } else {
            powders.push("");
        }
    }
    // console.log(equipments)
    return equipments;
}
let tomes;
/**
 * Decode the tome portion of an encoded build.
 *
 * @param {BitVectorCursor} cursor - a cursor into the BitVector representation of the build.
 * @returns {Tome[]}
 */


/**
 * Decode the skillpoint portion of an encoded build.
 *
 * @param {BitVectorCursor} cursor - a cursor into the BitVector representation of the build.
 * @returns {number[]}
 */
function decodeSp(cursor) {
    const skillpoints = [];
    switch (cursor.advanceBy(DEC.SP_FLAG.BITLEN)) {
        case DEC.SP_FLAG.AUTOMATIC: return null;
        case DEC.SP_FLAG.ASSIGNED: {
            for (let i = 0; i < DEC.SP_TYPES; ++i) {
                switch (cursor.advanceBy(DEC.SP_ELEMENT_FLAG.BITLEN)) {
                    case DEC.SP_ELEMENT_FLAG.ELEMENT_ASSIGNED: {
                        // Sign extend the n-bit sp to 32 bits, read as 2's complement
                        const extension = 32 - DEC.MAX_SP_BITLEN;
                        let skp = cursor.advanceBy(DEC.MAX_SP_BITLEN) << extension >> extension;
                        skillpoints.push(skp);
                        break;
                    }
                    case DEC.SP_ELEMENT_FLAG.ELEMENT_UNASSIGNED: {
                        skillpoints.push(null); 
                        break;
                    }
                }
            }
        }
    }
    return skillpoints;
}
const wynn_version_names = [
    '2.0.1.1',
    '2.0.1.2',
    '2.0.2.1',
    '2.0.2.3',
    '2.0.3.1',
    '2.0.4.1',
    '2.0.4.3',
    '2.0.4.4',
    '2.1.0.0',
    '2.1.0.1',
    '2.1.1.0',
    '2.1.1.1',
    '2.1.1.2',
    '2.1.1.3',
    '2.1.1.4',
    '2.1.1.5',
    '2.1.1.6',
    '2.1.1.7',
    '2.1.2.0',
    '2.1.3.0',
    '2.1.3.4',
    '2.1.4.0',
    '2.1.5.0',
    '2.1.6.0'
];

const WYNN_VERSION_LATEST = wynn_version_names.length - 1;
// Default to the newest version.
let wynn_version_id = WYNN_VERSION_LATEST;
const VECTOR_FLAG = 0xC;
const VERSION_BITLEN = 10;
function decodeLevel(cursor) {
    const flag = cursor.advanceBy(DEC.LEVEL_FLAG.BITLEN);
    switch (flag) {
        case DEC.LEVEL_FLAG.MAX: return DEC.MAX_LEVEL;
        case DEC.LEVEL_FLAG.OTHER: return cursor.advanceBy(DEC.LEVEL_BITLEN);
        default: 
            throw new Error(`Encountered unknown flag when parsing level!`)
    }
}


async function loadLatestVersion() {
    const latestVerName = wynn_version_names[WYNN_VERSION_LATEST];

    const loadPromises = [ 
        item_loader.process_remote(data),
        item_loader.init_maps(),
        ingredient_loader.process_remote(ing_data, recipe_data),
        ingredient_loader.init_maps(),
        load_encoding_constants(latestVerName)
    ];

    await Promise.all(loadPromises);
}

/**
 * Load an older version of the data, decoded from the build's hash.
 */
async function loadOlderVersion() {
    const updateMsg = 'This build was created in an older version of wynncraft '
                + `(${wynn_version_names[wynn_version_id]} < ${wynn_version_names[WYNN_VERSION_LATEST]}). `
                + 'Would you like to update to the latest version? Updating may break the build and ability tree.';

    const decodingVersion = wynn_version_id;
    // Upgrade the build to the latest version
    if (true) {
        wynn_version_id = WYNN_VERSION_LATEST;
    }

    const versionName = wynn_version_names[wynn_version_id];
    const decodingVersionName = wynn_version_names[decodingVersion];
    assert(decodingVersion <= wynn_version_id, "decoding version cannot be larger than the encoding version.");
    const loadPromises = [ 
        item_loader.load_old_version(versionName),
        ingredient_loader.load_old_version(versionName),
        
        load_encoding_constants(versionName, decodingVersionName)
    ];
    // console.log("Loading old version data...", versionName)
    await Promise.all(loadPromises);
}

async function decodeHash(url) {
    shared_url = url
    const urlTag = url.split('#')[1];

    if (!urlTag) {
        await loadLatestVersion();
        return null;
    }

    // Binary encoding encodes the first character of the hash to be > 11 (or > B in Base64). if it isn't, fallback to legacy parsing.
    if (Base64.toInt(urlTag[0]) <= 11) { return await handleLegacyHash(urlTag); }

    // Binary encoding, Create the BitVector from the URL.
    // The vector length is actually automatically calculated in the constructor but it's here just in case.
    const vec = new BitVector(urlTag, urlTag.length * 6);
    const cursor = new BitVectorCursor(vec, 0);

    // The version of the data.
    wynn_version_id = decodeHeader(cursor);

    // Load the correct data for the provided version, includes encoding data.
    // The reason we differentiate is that most of the heavy data can be loaded
    // locally if the version is the latest version.
    if (wynn_version_id !== WYNN_VERSION_LATEST) {
        // console.log("load old")
        await loadOlderVersion();
    } else if (wynn_version_id === WYNN_VERSION_LATEST) {
        // console.log("load new")
        await loadLatestVersion();
    }

    // Decode all build information from the BitVector.
    const equipment = decodeEquipment(cursor);
    // const tomes = decodeTomes(cursor);
    // const skillpoints = decodeSp(cursor);
    // const level = decodeLevel(cursor);
    // console.log(equipment)
    // Get the class from the weapon to read aspects
    let weaponType;
    const weaponName = equipment[8];
    switch (weaponName.slice(0, 3)) {
        case "CI-": weaponType = decodeCustom({hash: weaponName.substring(3)}).statMap.get("type"); break;
        case "CR-": weaponType = decodeCraft({hash: weaponName.substring(3)}).statMap.get("type"); break;
        default: weaponType = item_loader.getItemMap().get(weaponName).type;
    }
    const playerClass = wep_to_class.get(weaponType);
    return [...equipment, playerClass, url]
    // const aspects = decodeAspects(cursor, playerClass);

    // This provides the data for atree population, no other explicit step
    // needed in the decoder
    // atree_data = cursor.consume(); 

    // Populate all input fields apart from skillpoints, which need to be populated after build calculation
    // for (const [i, eq] of equipment.entries()) { setValue(equipment_inputs[i], eq); } // Equipment
    // for (let [i, powderset] of powders.entries()) { setValue(powder_inputs[i], powderset); } // Powders
    // for (const [i, tome] of tomes.entries()) { setValue(tomeInputs[i], tome); } // Tomes
    // setValue("level-choice", level); // Level

    // Aspects
    // for (const [i, aspectAndTier] of aspects.entries()) {
    //     if (aspectAndTier !== null) {
    //         const [aspect, tier] = aspectAndTier;
    //         setValue(aspectInputs[i], aspect);
    //         setValue(aspectTierInputs[i], tier);
    //     }
    // }

    // return skillpoints;
}
// let url0 = "https://wynnbuilder.github.io/builder/#CN0jt00000000mM72eWy4ko1hcNkyFtJAp7VI10"
// let url2 = "https://wynnbuilder.github.io/builder/#CN0O0H5GHWHoJ26ZdYanZ2RY4WGDY0g6S2y5g6g6S2u4982eQm9mNeQeQm9WJaW8Wg1d0VXgXg1dmCH2Y0g6S2y5g6g6SYu490MDlSvVkJAx7VY21"
// let url3 = "https://hppeng-wynn.github.io/builder#7_07R0mG0JL0Qx0GQ0K20K40OM0Qk0U11221V041g10009I10009I010009I1004fIzz++++-tMpxfswB"
// let urls = [url0, url2, url3]
// let urls = process.argv[2];
let urls = process.argv.slice(2)
// let urls = ["https://wynnbuilder.github.io/builder/#CMG4KQKZKQWcWcWpec81xEGKsT2pixuhPtHTI4mcucmcuc4bid0d81H0RYR2RYRIKoUYPY4W4EynTnb-ZdpfMlk1", "https://wynnbuilder.github.io/builder/#CN0G702EWi3dQm28M0H15omW8lHE10204080G00+lbts3Td0"]
// let urls = ["https://wynnbuilder.github.io/builder/#CN0G702EWi3dQm28M0H15omW8lHE10204080G00+lbts3Td0"]
// let urls =  JSON.parse(process.argv.slice(2));
// let urls = ["https://wynnbuilder.github.io/builder/#CMG4KQKZKQWcWcWpec81xEGKsT2pixuhPtHTI4mcucmcuc4bid0d81H0RYR2RYRIKoUYPY4W4EynTnb-ZdpfMlk1"]
// let urls = [ "https://wynnbuilder.github.io/builder/#CN000G0EWi3wtmM76eG15EG0AF4080G0W0010uzK-Y-knA0"]
// let urls = ["https://wynnbuilder.github.io/builder/#CN00000000000mM72eWy4ko1hcNE1040800+dx9bvZFf0"]
// let urls = ["https://wynnbuilder.github.io/builder/#CNG4KQKZKQWcWcWpec81xEGKsT2pixuhPtHTI4mcucmcuc4bid0d81H0RYR2RYRIKoUYPY4W4EynTnb-ZdpfMlk1"]
const response = []

// console.log(await decodeHash(url))
for (const u of urls) {
    response.push(await decodeHash(u))
}
console.log(JSON.stringify(response))