const capitalize = require('./capitalize');


/**
 * From SCSS variables extrated from SCSS file
 * returns color names and CSS variable
 *
 * @param {object} object Object with SCSS variables
 * @returns {array} Colors
 */
function getColorNamesFromObject (object) {
    const names = [];

    for (let name in object) {
        const value = object[name];

        if (value && typeof value === 'object') {
            const subItems = getColorNamesFromObject(object[name]);
            subItems.forEach((subItem) => {
                names.push({
                    name: [name].concat(subItem.name),
                    cssVariable: name + '-' + subItem.cssVariable,
                    group: capitalize(name),
                });
            });
        } else {
            names.push({
                name: [name],
                cssVariable: name.replace(/\s/g, '-').replace(/\+/g, '-'),
                group: '',
            });
        }
    }

    return names;
}

/**
 * Filter out non-unique values
 *
 * @param {array} names List of colors
 * @returns {array} Unique values from names
 */
function unique (names) {
    const ids = {};
    const result = [];

    for (let i = 0; i < names.length; i++) {
        if (!(names[i].name in ids)) {
            ids[names[i].name] = true;
            result.push(names[i]);
        }
    }

    return result;
}

/**
 * Returns color names and CSS variable
 *
 * @param {object} object Object with SCSS variables
 * @param {boolean} [themed=false] Return cssVariable name for theme instead for desugn system color
 * @returns {array} Colors
 */
module.exports = function getColorNames (object, themed = false) {
    let names = [];

    if (themed) {
        for (let theme in object) {
            names = names.concat(getColorNamesFromObject(object[theme]));
        }
    } else {
        names = getColorNamesFromObject(object);
    }

    // Convert names into strings and to variables add CSS variable prefix
    names.forEach((item) => {
        item.name = item.name.length > 1 ? '(' + item.name.join(' ') + ')' : item.name[0];
        item.cssVariable = (themed ? '--t-' : '--c-') + item.cssVariable;
    });

    names = unique(names);

    return names;
};
