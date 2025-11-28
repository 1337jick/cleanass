/**
 * Entity state
 *
 * @typedef {object} EntityState
 * @property {boolean} clickable User can click the item
 * @property {boolean} hoverable Item can be hovered
 * @property {boolean} hidden Item is not visible to the user
 * @property {boolean} disabled Item is disabled, user neither can click, nor hover it
 * @property {boolean} active Item is active, affects only visual style
 * @property {boolean|number} hovered Internal. Item is hovered, count of hovered elements. We use count to prevent element showing / hiding on mouse movement, eg. between hoverable and popover
 * @property {number} positioned Internal. Item is position, using count to allow observing when it changes
 */

/**
 * Default entity state
 */
export default {
    clickable: false,
    hoverable: false,
    hidden: false,
    disabled: false,
    active: false,
    hovered: 0,
    positioned: 0,
};
