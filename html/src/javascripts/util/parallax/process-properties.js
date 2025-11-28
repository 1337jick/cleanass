const REGEX_PROPERTY_VALUE = /-?[\d.]+/g;

/**
 * Convert CSS property and value into an object which will be used
 * to update the element style
 * Extracts numbers
 *
 * @example
 *     processProperty('test', 'translate(10%, 20%)')
 *     output:
 *         {
 *             property: 'test',
 *             string: ['translate(', '%, ', '%)'],
 *             values: [10, 20]
 *         }
 *
 * @param {string} name CSS property name
 * @param {string} value CSS property value
 * @returns {object}
 */
export function processProperty(name, value) {
    const values = [];
    const string = String(value).replace(REGEX_PROPERTY_VALUE, (v) => {
        values.push(parseFloat(v));
        return '%d';
    });

    return {
        property: name,
        string: string.split('%d'),
        values: values,
    };
}

/**
 * Convert CSS properties and values into objects which will be used
 * to update element styles
 *
 * @param {object} properties CSS properties
 * @returns {array} List of objects
 */
export default function processProperties(properties) {
    const props = [];

    for (let name in properties) {
        props.push(processProperty(name, properties[name]));
    }

    return props;
}
