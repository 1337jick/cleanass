const REGEX_LINK = /<link[^>]+rel=("stylesheet"|'stylesheet')[^>]+>/g;
const REGEX_HREF = /href=("([^"]+)"|'([^']+)')/;
const REGEX_STYLE = /<style([^>]*?)>([\s\S]*?)<\/style>/g;
const REGEX_TYPE = /type=("([^"]+)"|'([^']+)')/;

/**
 * Extract stylesheet information from the HTML
 *
 * @param {string} html HTML
 * @returns {array} List of stylesheets with `href`, `url` and `html`
 */
export default function extractStylesheets(html) {
    const stylesheets = [];

    // Extract <style>
    html.replace(REGEX_STYLE, (style, attrs, content) => {
        const type = attrs.match(REGEX_TYPE);

        if (!type || type[2] === 'text/css' || type[3] === 'text/css') {
            stylesheets.push({
                html: style,
                content: content.replace(/\r\n/g, '\n'),
            });
        }
    });

    // Extract <link>
    html.replace(REGEX_LINK, (link) => {
        const href = link.match(REGEX_HREF);

        if (href) {
            stylesheets.push({
                html: link,
                href: href[2] || href[3],
                url: (href[2] || href[3]).replace(document.location.origin, ''),
            });
        }
    });

    return stylesheets;
}
