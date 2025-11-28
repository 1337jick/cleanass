/**
 * Returns whether two objects have the same values for given properties or not
 *
 * @param {object} objectA Object A
 * @param {object} objectB Object B
 * @param {array} properties List of property names
 * @returns {boolean} True if properties for both objects are the same, otherwise false
 */
export default function isDifferent(objectA, objectB, properties) {
    if ((objectA && !objectB) || (!objectA && objectB)) return true;

    for (let i = 0; i < properties.length; i++) {
        const name = properties[i];
        if (objectA[name] !== objectB[name]) {
            return true;
        }
    }

    return false;
}
