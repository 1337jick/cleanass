import namespace from 'util/namespace';

const REGEX_SCRIPTS = /(<script([^>]+src=("([^"]+)"|'([^']+)'))?[^>]*>)([\s\S]*?)<\/script>/g;

// Make sure script is not cached, that will trigger it to be executed on each page load
const REGEX_NO_CACHE = /<script[^>]*data-ajax-page-no-cache/;

/**
 * Extract <script> elements from the HTML
 *
 * @param {string} html HTML
 * @returns {array} List of scripts with `src`, `async` and `defer`
 */
export default function extractScripts(html) {
    const scripts = [];

    html.replace(REGEX_SCRIPTS, (all, tag, _a, _src, srcA, srcB, content) => {
        const src = srcA || srcB;
        const type = all.match(/<script[^>]*[\s\r\n\t]type="([^"]+)"/);
        const noCache = !!all.match(REGEX_NO_CACHE);

        if (type && (type[1] !== 'application/javascript' || type[1] !== 'text/javascript')) {
            // Not a valid type
            return;
        } else if (content && content.match(/browser-sync/)) {
            // Browser-sync script, we don't need to load it again
            return;
        } else if (src && src.match(/(google-analytics|mc\.yandex\.ru\/metrika\/tag\.js)/)) {
            // Ignore google analytics and yandexMetrika
            return;
        }

        if (src) {
            scripts.push({
                id: noCache ? namespace() : null,
                src: src.replace(document.location.origin, ''),
                async: !!tag.match(/\basync\b/),
                defer: !!tag.match(/\bdefer\b/),
            });
        } else {
            scripts.push({
                id: noCache ? namespace() : null,
                content: content,
            });
        }
    });

    return scripts;
}
