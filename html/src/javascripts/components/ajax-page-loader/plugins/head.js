/* global process */

import barba from '@barba/core';
import $ from 'common/jquery';
import map from 'lodash/map';
import differenceBy from 'lodash/differenceBy';
import { setCookie } from 'util/cookie';

import extractStylesheets from '../utils/extract-stylesheets';
import extractScripts from '../utils/extract-scripts';
import extractLang from '../utils/extract-lang';

import { PRESERVE_STYLESHEETS, DEFAULT_TRANSITION } from 'config/ajax-page-loader';

// Enable caching for $.getScript, needed for PWA to work
$.ajaxSetup({
    cache: true,
});

/**
 * Inject new CSS and JS into page
 */
export default {
    install(barba) {
        this.barba = barba;
        this.stylesheetsRemove = [];
    },

    init() {
        // Find all existing scripts
        this.scripts = map($('script').toArray(), (script) => {
            const src = script.getAttribute('src');
            return {
                content: script.textContent,
                src: src ? src.replace(document.location.origin, '') : '',
            };
        });

        this.barba.hooks.before(this.before.bind(this));
        this.barba.hooks.afterLeave(this.afterLeave.bind(this));
        this.barba.hooks.after(this.after.bind(this));

        // Validate that transition set in DEFAULT_TRANSITION actually exists
        if (process.env.NODE_ENV === 'development') {
            const exists = !!barba.transitions.store.all.find((transition) => transition.name === DEFAULT_TRANSITION);
            if (!exists) {
                console.error(`AjaxPageLoader: transition "${DEFAULT_TRANSITION}" doesn't exist, please check your "html/src/javascripts/config/ajax-page-loader.js"`);
            }
        }
    },

    before() {
        // Find all existing stylesheets
        this.stylesheets = map($('link[rel="stylesheet"], style:not([type]), style[type="text/css"]').toArray(), (stylesheet) => {
            if (stylesheet.localName == 'style') {
                return {
                    content: stylesheet.textContent.replace(/\r\n/g, '\n'),
                };
            } else {
                const href = stylesheet.getAttribute('href');
                return {
                    href: href,
                    url: href.replace(document.location.origin, ''),
                };
            }
        });
    },

    /**
     * After previous page has been transitioned out insert new stylesheets and scripts
     *
     * @param {object} data Data
     */
    afterLeave(data) {
        const preserveStylesheets = !!data.preserveStylesheets;
        const nextStylesheets = extractStylesheets(data.next.html);
        const nextScripts = extractScripts(data.next.html);

        // Language
        const lang = extractLang(data.next.html);
        if (lang) {
            // Change document language, can used by CSS and JS
            document.documentElement.lang = lang;

            // Set language cookie for PHP
            setCookie('hl', lang);
        }

        // Some animation may require stylesheet to be preserved if page content is replaced
        // only partially
        if (preserveStylesheets) {
            this.stylesheetsRemove = [];
        } else {
            this.stylesheetsRemove = differenceBy(this.stylesheets, nextStylesheets, (s) => s.url || s.content);

            if (PRESERVE_STYLESHEETS.length) {
                this.stylesheetsRemove = this.stylesheetsRemove.filter(({ href, content }) => {
                    // If we return 'false' then stylesheet will be filtered out and won't be removed from DOM
                    // If any of the PRESERVE_STYLESHEETS predicates matches, then `some` will return true
                    return !PRESERVE_STYLESHEETS.some((predicate) => {
                        if (predicate.href && typeof predicate.href === 'string') {
                            return href === predicate.href;
                        } else if (predicate.href && predicate.href instanceof RegExp) {
                            return predicate.href.test(href);
                        } else if (predicate.content && typeof predicate.content === 'string') {
                            return content === predicate.predicate;
                        } else if (predicate.content && predicate.content instanceof RegExp) {
                            return predicate.content.test(content);
                        } else {
                            return false;
                        }
                    });
                });
            }
        }

        // Add new stylesheets
        const stylesheetsAdd = differenceBy(nextStylesheets, this.stylesheets, (s) => s.url || s.content);
        const stylesheetPromise = Promise.all(
            map(stylesheetsAdd, (stylesheet) => {
                return new Promise((resolve) => {
                    const $stylesheet = $(stylesheet.html);

                    if ($stylesheet.is('link')) {
                        $stylesheet.on('load error', resolve);
                    } else {
                        resolve();
                    }

                    $('head').append($stylesheet);
                });
            }),
        );

        this.stylesheets = nextStylesheets;

        // Add new scripts
        const scriptsAdd = differenceBy(nextScripts, this.scripts, (s) => s.id || s.src || s.content);
        this.scripts = this.scripts.concat(scriptsAdd);

        const scriptsPromise = Promise.all(
            map(scriptsAdd, (script) => {
                if (script.src) {
                    return new Promise((resolve) => {
                        $('body').append('<script src="' + script.src + '" type="text/placeholder"></script>');
                        $.getScript(script.src)
                            .then(resolve)
                            .catch(() => {
                                // Loading failed, could be third party script, add script as just as <script> tag
                                console.error(`AjaxPageLoader failed to load "${script.src}" script`);
                                $('body').append('<script src="' + script.src + '"></script>');
                                resolve();
                            });
                    });
                } else if (script.content) {
                    try {
                        $('body').append('<script>' + script.content + '</script>');
                    } catch (err) {
                        console.error(err);
                    }

                    return Promise.resolve();
                }
            }),
        );

        return Promise.all([stylesheetPromise, scriptsPromise]);
    },

    /**
     * After new page has loaded and shown remove stylesheets which we don't need anymore
     */
    after() {
        const stylesheetsRemove = this.stylesheetsRemove;

        for (let i = 0; i < stylesheetsRemove.length; i++) {
            if (stylesheetsRemove[i].href) {
                $(`link[href$="${stylesheetsRemove[i].href}"]`).remove();
            } else {
                $('style').each(function () {
                    if (this.textContent === stylesheetsRemove[i].content) {
                        $(this).remove();
                    }
                });
            }
        }
    },
};
