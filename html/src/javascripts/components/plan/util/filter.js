/**
 * Change filter value type to boolean and number
 *
 * @param {any} filterValue Filter value
 * @returns {object} Object with filter value in different types
 */
function typeCastFilterValue (filterValue) {
    const isArray = Array.isArray(filterValue);
    const isObject = $.isPlainObject(filterValue);
    const filterValueBoolean = isArray || isObject ? undefined : ['off', '0', 'false', ''].includes(filterValue) ? false : !!filterValue;
    const filterValueNumber = isArray || isObject ? undefined : typeof filterValue === 'string' ? parseFloat(filterValue) : undefined;

    return {
        isArray: isArray,
        isObject: isObject,

        raw: filterValue,
        boolean: filterValueBoolean,
        number: filterValueNumber,
        all: [filterValue, filterValueBoolean, filterValueNumber],
    };
}

/**
 * Match filter and item value
 *
 * @param {any} filterValue Filter value
 * @param {any} itemValue Item value
 * @returns {boolean} True if matches, otherwise false
 */
export function matchValues (filterValue, itemValue) {
    filterValue = typeCastFilterValue(filterValue);

    if (filterValue.all.includes(itemValue)) {
        return true;
    } else if (filterValue.isObject && 'from' in filterValue.raw && 'to' in filterValue.raw) {
        // Range filter
        if (typeof itemValue === 'number') {
            const valueFrom = parseFloat(filterValue.raw.from);
            const valueTo = parseFloat(filterValue.raw.to);

            if (itemValue >= Math.min(valueFrom, valueTo) && itemValue <= Math.max(valueFrom, valueTo)) {
                return true;
            } else {
                return false;
            }
        } else {
            // Invalid item value, assume that filter has passed
            return true;
        }
    } else if (filterValue.isArray) {
        // Filters are list of features, could be a group of checkboxes
        for (let i = 0; i < filterValue.raw.length; i++) {
            if (!matchValues(filterValue.raw[i], itemValue)) {
                return false;
            }
        }

        return true;
    } else if (filterValue.isObject) {
        // Deep object
        if (itemValue && typeof itemValue === 'object') {
            for (let name in filterValue.raw) {
                if (name in itemValue && !matchValues(filterValue.raw[name], itemValue[name])) {
                    return false;
                }
            }
        }

        return true;
    } else {
        // For empty string assume we don't need to filter
        const isEmptyString = filterValue.raw === '';

        // Simple filter value, could be a checkbox, radio or select
        if (Array.isArray(itemValue)) {
            // Item value is an array, pass if one item value matches filter value
            if (itemValue.length) {
                for (let i = 0; i < itemValue.length; i++) {
                    if ((isEmptyString && typeof itemValue[i] === 'string') || filterValue.all.includes(itemValue[i])) {
                        return true;
                    }
                }
            } else if (isEmptyString) {
                return true;
            }

            return false;
        } else {
            // Simple value
            return (isEmptyString && typeof itemValue === 'string') || filterValue.all.includes(itemValue);
        }
    }
}
