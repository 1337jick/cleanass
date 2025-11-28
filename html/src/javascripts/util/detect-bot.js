/*
 * Pattern list is based on https://github.com/monperrus/crawler-user-agents/blob/master/crawler-user-agents.json
 * for most popular serach engines
 */

const PATTERNS = [
    // google
    /(Googlebot\/|Googlebot-(Mobile|Image|News|Video)|Google-(Adwords-Instant|xrawler|Structured-Data-Testing-Tool|PhysicalWeb|Site-Verification|Certificates-Bridge|Read-Aloud)|Mediapartners-Google|Mediapartners \(Googlebot\)|APIs-Google|Google Favicon|Google Web Preview)/,
    // duckduckgo
    /DuckDuckBot/,
    // bing
    /(bingbot|BingPreview\/)/,
    // baidu
    /(Baiduspider|Baidu-YunGuanCe)/,
    // yahoo
    /(Yahoo Link Preview|Y!J|Slurp)/,
    // yandex
    /Yandex(Bot|Images|AccessibilityBot|MobileBot|Metrika|Turbo|ImageResizer|Video|AdNet|Blogs|Calendar|Direct|Favicons|ForDomain|Market|Media|MobileScreenShotBot|News|OntoDB|Pagechecker|Partner|RCA|SearchShop|Sitelinks|SpravBot|Tracker|Vertis|Verticals|Webmaster|ScreenshotBot)/,
    // naver
    /Yeti/,
    // ask
    /Teoma/,
    // social
    /(Applebot|Facebot|facebookexternalhit|Twitterbot|TelegramBot|WhatsApp)/,
    // archive
    /heritrix/,
];

let isABot = null;

export default function isBot() {
    if (isABot === null) {
        isABot = false;

        for (let i = 0; i < PATTERNS.length; i++) {
            if (PATTERNS[i].test(navigator.userAgent)) {
                isABot = true;
                return true;
            }
        }
    }
    return isABot;
}
