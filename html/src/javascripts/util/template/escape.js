let tempFragment = null;

function getTemp () {
    return tempFragment || (tempFragment = document.createElement('textarea'));
}

/**
 * Escape HTML entities
 *
 * @param {string} html HTML
 * @returns {string} HTML with entities escaped
 */
export function escapeHTML(html) {
    const temp = getTemp();
    temp.textContent = html;
    return temp.innerHTML;
}

/**
 * Unescape HTML entities
 *
 * @param {string} html HTML
 * @returns {string} HTML with entities unescaped
 */
export function unescapeHTML(html) {
    const temp = getTemp();
    temp.innerHTML = html;
    return temp.textContent;
}

/**
 * Escape HTML attribute value
 *
 * @param {string} value Attribute value
 * @returns {string} Attribute value with entities escaped
 */
export function escapeHTMLAttr(value) {
    const temp = getTemp();
    temp.setAttribute('test', value);
    return temp.attributes.test.textContent.replace(/'/g, '&#39;').replace(/"/g, '&quot;');
}

