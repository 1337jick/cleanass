import { createGroup, closeGroup } from 'util/dev-tools/util/group';
import { ENABLED, SEO_TEXT_TAGS_ENABLED, SEO_TEXT_TAGS_IGNORE_SELECTOR } from 'config/dev-tools';

/**
 * Check if text is inside semantic tags
 *
 * This code runs only in development mode and is removed from production build
 */
if (ENABLED && SEO_TEXT_TAGS_ENABLED) {
    const REGEX_WHITESPACE = /[\s\t\r\n]/g;
    const CSS_SELECTOR = `body *:not(${ SEO_TEXT_TAGS_IGNORE_SELECTOR }):not(${ SEO_TEXT_TAGS_IGNORE_SELECTOR.split(',').join(' *,') } *)`;

    const checkSEOTextTags = function () {
        const elements = Array.from(document.querySelectorAll(CSS_SELECTOR));

        elements.forEach((element) => {
            const text = element.textContent.trim();
            if (text.length) {
                const nodes = element.childNodes;
                for (let i = 0; i < nodes.length; i++) {
                    if (nodes[i].nodeType === Node.TEXT_NODE) {
                        const text = nodes[i].textContent.trim();
                        const textStripped = text.replace(REGEX_WHITESPACE, '');

                        // We ignore that 1 character because that could be decorative symbol, eg. `"`
                        if (textStripped.length > 1) {
                            const textFormatted = text.length > 10 ? (text.trim().substring(0, 10) + '...') : text;

                            createGroup('seo-text', 'SEO - Text tags', 'Text which is not inside semantic HTML elements');
                            console.warn(`Text "${ textFormatted}" is not inside semantic element. Parent element:\n`, element);
                        }
                    }
                }
            }
        });

        closeGroup('seo-text');
    };

    checkSEOTextTags();
}
