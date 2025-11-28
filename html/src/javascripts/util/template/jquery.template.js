import $ from 'common/jquery';
import template from 'lodash/template';
import createPlugin from 'jquery-plugin-generator';

// Helpers / variables in templates
import each from 'lodash/each';
import numberFormat from 'util/template/number-format';
import transchoice from 'util/template/transchoice'; // enable if needed
import { lazyImage, lazyPicture, image, picture } from 'util/template/image';
import { escapeHTML, unescapeHTML } from 'util/template/escape';
import preposition_nbsp from '@videinfra/static-website-builder/plugins/twig/symfony-filters/preposition_nbsp.js';

// Uncomment if needed
// import { icon } from 'util/template/icon';

// Global variables available in templates
const GLOBAL_TEMPLATE_VARIABLES = {
    each,
    striptags: (html) => html.replace(/<\/?[^<>]+>/g, ''),
    numberFormat,
    transchoice,
    lazyImage,
    lazyPicture,
    image,
    picture,
    escape: escapeHTML,
    preposition_nbsp,
    nl2br: (text) => text.replace(/\n/g, '<br>'),
    // icon,
};

/**
 * Client-side template rendering based on _.template
 *
 * Renders data using _.template where template is defined in <script type="text/template">
 * tag in the place where template is defined
 */
class Template {
    static get Defaults() {
        return {
            selector: 'script[type="text/template"]',

            // Remove all siblings before rendering content
            removeSiblings: false,

            // Remove template itself
            removeTemplate: true,

            // Either 'append' or 'prepend'
            insertMode: 'append',

            // Post filter function
            postFilter: null,
        };
    }

    constructor($element, opts) {
        const options = $.extend({}, this.constructor.Defaults, opts);

        const $container = $element;
        const $template = $container.find(options.selector).addBack(options.selector); // template <script> tag

        // Detect siblings, etc
        // But ignore scripts since they might be for other templates or some third party script
        // (eg. cloudflare may inject a script for email deobfuscation which it removes after executed)
        const $prev = !options.removeSiblings && $template.prevAll().not('script').eq(0);
        const $next = !options.removeSiblings && $template.nextAll().not('script').eq(0);
        const $last = options.removeSiblings && $template.prevAll().not('script').eq(0);
        const $parent = $template.parent();

        // Process template
        const tmplHTML = (this.tmplHTML = this.processTemplate($template.html()));
        let tmpl;

        try {
            tmpl = template(tmplHTML);
        } catch (err) {
            console.warn('Error parsing template', tmplHTML);
            console.error(err);
        }

        this.dataVariableName = $template.data('templateVariable') || null;

        // Remove template, optional, by default true
        if (options.removeTemplate) {
            $template.remove();
        }

        // References to elements where <script> tag is located and where we will insert rendered content
        this.$prev = $prev.length ? $prev : null;
        this.$next = $next.length ? $next : null;
        this.$parent = $parent.length ? $parent : null;
        this.$last = $last.length ? $last : null;

        this.template = tmpl;
        this.options = options;

        // If removeSiblings is used then we can replace only when needed
        // Variable to store last generated HTML
        this.allowHTMLCache = options.removeSiblings;
        this.replaceHTMLCache = null;
    }

    /**
     * Process template
     * There could be expressions in the attributes which could be escaped
     * and show up as HTMl entities
     *
     * @param {string} html HTML template
     * @returns {string} Template
     * @protected
     */
    processTemplate(html) {
        // Encoded HTML entities
        // < - &lt;
        // < - &#x3C;
        // % - &#x25;
        // space - &#x20;
        // > - &gt;
        // > - &#x3E;

        html = html.replace(/(&lt;|&#x3C;)(%|&#x25;)(-|=)(.*?)(%|&#x25;)(&gt;|&#x3E;)/g, (_all, _prefix, _prefixPerc, type, content) => {
            // Return unescaped expression, but value which expression returns should be escaped
            return `<%${type} escape(${unescapeHTML(content)}) %>`;
        });

        return html;
    }

    /**
     * Remove rendered HTML from DOM
     */
    reset() {
        const $prev = this.$prev;
        const $next = this.$next;
        const $parent = this.$parent;
        let $start = $prev ? $prev.next() : null;

        if (!$prev && $next) {
            $start = $parent.children().eq(0);
        }

        if ($start) {
            let $temp;

            while ($start.length && (!$next || !$start.is($next))) {
                $temp = $start;
                $start = $start.next();
                $temp.remove();
            }
        } else if ($parent && !this.allowHTMLCache) {
            // We keep content if cache is allowed, if it will be necessery
            // it will be removed in .append(), otherwise remove it
            $parent.empty();
        }

        this.$last = null;
    }

    /**
     * Compile a template with data into a string
     *
     * @param {object|array} _data Data or list of data
     * @returns {string} HTML string
     */
    compile(_data) {
        const tmpl = this.template;
        const postFilter = this.options.postFilter;
        const insertMode = this.options.insertMode;
        const dataVariableName = this.dataVariableName;

        let data = Array.isArray(_data) ? _data : _data ? [_data] : [];
        let i = 0;
        let ii = data.length;
        let html = '';

        for (; i < ii; i++) {
            let itemData = $.extend(
                {
                    loop: {
                        index: i + 1,
                        index0: i,
                        first: i === 0,
                        last: i == ii - 1,
                    },
                },
                $.fn.template.vars,
            );

            if (dataVariableName) {
                itemData[dataVariableName] = data[i];
            } else {
                itemData = $.extend(itemData, data[i]);
            }

            try {
                let htmlItem = tmpl($.extend({}, $.fn.template.vars, itemData));

                if (insertMode === 'append') {
                    html += htmlItem;
                } else {
                    html = htmlItem + html;
                }
            } catch (err) {
                // Don't throw, output error message instead
                if (window.console) {
                    console.error('Error rendering template', err);
                    console.error('Template:', this.tmplHTML);
                    console.error('Data:', itemData);
                }
            }
        }

        if (typeof postFilter === 'function') {
            html = String(postFilter(html));
        }

        return html;
    }

    /**
     * Render data appending (or prepending depending on `options.insertMode`) to the DOM
     *
     * @param {object|array} _data Data or list of data
     */
    append(_data) {
        const $parent = this.$parent;
        let $prev = this.$prev;
        let $next = this.$next;
        let $last = this.$last;
        const insertMode = this.options.insertMode;

        const html = this.compile(_data);

        let $html;
        let updated = false;

        try {
            // Text content throws error
            $html = $(html);

            if (insertMode === 'append') {
                this.$last = $html.eq(-1);
            } else {
                this.$last = $html.eq(0);
            }
        } catch (error) {
            this.$last = null;
        }

        // Make sure these elements are still in the list
        if ($last && !$last.parent().length) {
            $last = $parent.children().eq(-1);
        }
        if ($prev && !$prev.parent().length) {
            $prev = $parent.children().eq(-1);
        }
        if ($next && !$next.parent().length) {
            $next = $parent.children().eq(-1);
        }

        if ($last && $last.length) {
            if (insertMode === 'append') {
                $last.after($html && $html.length ? $html : html);
            } else {
                $last.before($html && $html.length ? $html : html);
            }

            updated = true;
        } else if ($prev && $prev.length) {
            $prev.after($html && $html.length ? $html : html);
            updated = true;
        } else if ($next && $next.length) {
            $next.before($html && $html.length ? $html : html);
            updated = true;
        } else if ($parent) {
            if (insertMode === 'append' || !this.allowHTMLCache || this.replaceHTMLCache !== html) {
                $parent.empty();
                updated = true;

                if (insertMode === 'append') {
                    $parent.append($html && $html.length ? $html : html);
                } else {
                    $parent.prepend($html && $html.length ? $html : html);
                }
            }
        }

        if (updated) {
            this.replaceHTMLCache = html;
            $parent.plugins();

            if ($.fn.reveal) {
                $parent.parents('[data-plugin~="reveal"]').addBack('[data-plugin~="reveal"]').reveal('update');
            }
        }
    }

    /**
     * Render data replacing previously rendered data
     *
     * @param {object|array} _data Data or list of data
     */
    replace(_data) {
        this.reset();
        this.append(_data);
    }
}

$.fn.template = createPlugin(Template);
$.fn.template.vars = GLOBAL_TEMPLATE_VARIABLES;

export default Template;
