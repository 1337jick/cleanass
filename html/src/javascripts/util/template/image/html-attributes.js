import escape from 'lodash/escape';
import map from 'lodash/map';

const NO_VALUE_ATTRIBUTES = ['disabled', 'readonly', 'required', 'download', 'checked', 'loop', 'muted', 'controls', 'playsinline', 'disablePictureInPicture', 'autoplay', 'autofocus'];

/**
 * Output HTML attributes as HTML
 * Implementation matches html/src/html/macros/html-attributes.twig htmlAttributes macro
 *
 * @param {object} attrs Attributes
 * @returns {string} HTML
 */
export default function htmlAttributes(attrs) {
    return (
        ' ' +
        map(attrs, (value, name) => {
            if (value && typeof value === 'object') {
                return `${value}="${JSON.stringify(value)}"`;
            } else {
                if (value === true || value === false) {
                    if (NO_VALUE_ATTRIBUTES.indexOf(name) !== -1) {
                        // Value is not outputed for these attributes, only attribute name
                        if (value) {
                            return name;
                        }
                    } else if (name === 'autocomplete') {
                        // Convert to string "on" / "off"
                        return value === true ? 'on' : 'off';
                    } else if (name === 'autocapitalize') {
                        return value === true || value === 'sentences' ? 'on' : (value === 'words' || value === 'characters' ? value : 'off');
                    } else {
                        // Convert to string "true" / "false"
                        return value === true ? 'true' : 'false';
                    }
                } else {
                    return `${name}="${escape(value)}"`;
                }
            }
        }).join(' ')
    );
}
