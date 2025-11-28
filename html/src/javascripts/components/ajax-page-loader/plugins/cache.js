/**
 * After page has loaded trigger analytics
 */
export default function (config) {
    return {
        install(barba) {
            this.barba = barba;
            this.clearCacheUrls = config.clearCacheUrls || [];
        },

        init() {
            this.barba.hooks.before(this.before.bind(this));
            this.barba.cache.clear = this.clearCache.bind(this);
        },

        /**
         * Clear barba cache
         *
         * @example
         *     import barba from '@barba/core';
         *     barba.cache.clear()
         */
        clearCache() {
            const cache = this.barba.cache;
            let keys = [];

            for (let name in cache) {
                if (cache[name] instanceof Map) {
                    keys = cache[name].keys();
                    break;
                }
            }

            for (let key of keys) {
                cache.delete(key);
            }
        },

        before(data) {
            if (this.clearCacheUrls.indexOf(data.next.url.path) !== -1) {
                this.clearCache();
            }
        },
    };
}
