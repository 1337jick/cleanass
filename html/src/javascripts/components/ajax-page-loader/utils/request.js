import barba from '@barba/core';

/**
 * Request a url
 * We are overwriting native barba request function to add 'X-Requested-With',
 * everything else about it the same as in barba.js
 *
 * @param {string} url
 * @param {number} ttl
 * @param {object} requestError
 */
barba.request = function request(url, ttl = 2000, requestError) {
    return new Promise((resolve, reject) => {

        // Bust cloudfare cache, it ignores Cache-Control: no-cache header
        const requestURL = url + (url.includes('?') ? '&' : '?') + 'ajax';

        // Send request
        fetch(requestURL, {
            method: 'GET',
            headers: {
                'Accept': 'text/html,application/xhtml+xml,application/xml',
                'x-barba': 'yes',
                'X-Requested-With': 'XMLHttpRequest',
            },
            signal: AbortSignal.timeout(ttl),
        })
        .then(async response => {
            if (response.ok) {
                const responseURL = response.url.replace('?ajax', '').replace('&ajax', '');

                return {
                    html: await response.text(),
                    url: {
                        href: responseURL,
                        ...barba.url.parse(responseURL),
                    },
                };
            } else {
                throw new Error(`Something went wrong: ${response.status}`);
            }
        })
        .then(data => resolve(data))
        .catch((err) => {
            requestError(url, err);
            reject(err);
        });
    });
};
