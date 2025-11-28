/**
 * Extract "lang" attribute from the HTML
 *
 * @param {string} html HTML
 * @returns {string} Lang attribute
 */
export default function extractLang(html) {
    const lang = html.match(/(lang="([^"]+)"|lang='([^']+)'|lang=([a-z]+))/);
    if (lang) {
        return lang[2] || lang[3] || lang[4];
    } else {
        return document.documentElement.lang;
    }
}
