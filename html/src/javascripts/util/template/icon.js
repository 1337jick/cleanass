import { escapeHTMLAttr } from 'util/template/escape';

/**
 * Icon
 *
 * @param {string} name Icon name
 * @param {object} attrs Icon attributes
 * @returns {string} Icon HTML
 */
export function icon(name, attrs) {
    let filename = '/assets/images/icons.svg';
    let width = 0;
    let height = 0;
    let style = '';
    let className = '';
    let preserveAspectRatio = '';
    let title = '';

    if (attrs) {
        filename = attrs.source || filename;
        width = attrs.width || width;
        height = attrs.height || height;
        style = attrs.style || style;
        className = attrs.class || className;
        preserveAspectRatio = attrs.preserveAspectRatio || preserveAspectRatio;
        title = attrs.title || attrs.alt || '';
    }

    return `
        <svg class="icon icon-${escapeHTMLAttr(name)} ${escapeHTMLAttr(className)}"
            ${width ? `width="${escapeHTMLAttr(attrs.width)}"` : ''}
            ${height ? `height="${escapeHTMLAttr(attrs.height)}"` : ''}
            ${preserveAspectRatio ? `preserveAspectRatio="${escapeHTMLAttr(preserveAspectRatio)}"` : ''}
            ${title ? `aria-label="${escapeHTMLAttr(title)}"` : 'aria-hidden="true"'}
            ${width && height ? `
                viewBox="0 0 ${escapeHTMLAttr(attrs.width)} ${escapeHTMLAttr(attrs.height)}"
                style="--icon-width: ${escapeHTMLAttr(attrs.width)}; --icon-height: ${escapeHTMLAttr(attrs.height)}; ${style ? escapeHTMLAttr(style) : ''}"
            ` : (style ? `style="${escapeHTMLAttr(style)}"` : '')}
        >
            <use href="${escapeHTMLAttr(filename)}#${escapeHTMLAttr(name)}" xlink:href="${escapeHTMLAttr(filename)}#${escapeHTMLAttr(name)}"></use>
        </svg>
    `;
}
