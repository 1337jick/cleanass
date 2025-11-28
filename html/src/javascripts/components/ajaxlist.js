/**
 * JSON data loaded through ajax and rendered on client-side
 */

import $ from 'common/jquery';
import debounce from 'lodash/debounce';
import isEqual from 'lodash/isEqual';
import createPlugin from 'jquery-plugin-generator';
import PromiseWithResolvers from 'util/promise-with-resolvers';

import 'util/template/jquery.template';
import 'util/jquery/serializeobject';
import 'util/jquery/destroyed';
import namespace from 'util/namespace';
import 'util/jquery/find-element';
import { getElementScrollPosition } from 'util/css/get-element-scroll-position';

const BUTTON_SELECTOR = 'a, button, [role="button"]';

// Events which are triggered when starting to load and finished loading
const EVENT_LOADING = 'loading.ajaxlist';
const EVENT_LOADED = 'loaded.ajaxlist';

export default class AjaxList {
    static get Defaults() {
        return {
            // CSS selector to find filter elements
            filtersSelector: '.js-ajax-filters',

            // CSS selector to find list
            listSelector: '.js-ajax-list',

            // CSS selector to find element which will contain offset and count
            counterSelector: '.js-ajax-list-counter',

            // CSS selector to find empty view
            emptySelector: '.js-ajax-empty',

            // CSS selector to find empty message
            emptyMessageSelector: '.js-ajax-empty-message',

            // CSS selector to find button which will load more items
            moreSelector: '.js-load-more',

            // CSS selector to find pagination
            paginationSelector: '.js-load-more-pagination',

            // CSS selector to find template
            templateSelector: 'script[type="text/template"]',

            // Ajax request endpoint for list of items
            endpoint: null,

            // Ajax request endpoint method
            endpointMethod: 'GET',

            // Ajax request enpoint response format
            endpointFormat: 'json',

            // Remove siblings before rendering content, useful if there already
            // is pre-rendered content which needs to be removed; passed to the $.fn.template plugin
            removeSiblings: false,

            // Automatically reload on filter change instead of waiting for submit
            reloadOnFilterChange: false,

            // Allow native submit
            allowNativeSubmit: false,

            // Scroll to the list when content changes and list is not visible to the user
            scrollToList: false,

            // Percentage of screen height which must be visible when using 'scrollToList'
            scrollThreshold: 0.25,
        };
    }

    constructor(container, opts) {
        const options = (this.options = $.extend({}, this.constructor.Defaults, opts));
        const $container = (this.$container = $(container));
        const ns = (this.ns = namespace());

        const $list = (this.$list = $container.findElement(options.listSelector) || $container);
        const $filters = (this.$filters = $container.findElement(options.filtersSelector) || $container);
        const $more = (this.$more = $container.findElement(options.moreSelector) || $());
        const $moreButton = (this.$moreButton = $more.find(BUTTON_SELECTOR).addBack(BUTTON_SELECTOR));
        const $pagination = (this.$pagination = $container.findElement(options.paginationSelector) || $());
        this.$counter = $container.findElement(options.counterSelector) || $();
        this.$empty = $container.findElement(options.emptySelector) || $();
        this.$template = $list.findElement(options.templateSelector);

        // Cached last filter values, used to prevent sending request if filters haven't changed
        this.filterCache = null;

        // Initialize template for items
        if (this.$template) {
            this.$template.template({
                selector: options.templateSelector,
                removeSiblings: options.removeSiblings,
            });
        } else {
            console.warn('Template not found for ', this.$container.get(0));
            throw new Error(`Template not found. AjaxList requires a template for client-side rendering ${this.options.templateSelector}`);
        }

        // Initialize template for counter
        if (this.$counter.length) {
            this.$counter.template({
                removeSiblings: true,
            });
        }

        this.loading = false;
        this.total = undefined;
        this.offset = this.getItemCountFromDOM();

        // Hide pagination, it's for server-side use only, on client-side "More" button is used
        if ($pagination.length) {
            $pagination.addClass('is-hidden');
            $more.removeClass('is-hidden');
        }

        $moreButton.on(`click.${ns}`, this.load.bind(this));
        $container.on('destroyed', this.destroy.bind(this));

        // Throttle reloading to prevent inputs which trigger a lot of events (eg. range input) from triggering
        // many requests
        this.reloadDebounced = debounce(this.reload.bind(this), 16);

        if (options.reloadOnFilterChange) {
            $filters.on(`change.${ns}`, 'input[name], textarea[name], select[name]', this.reloadDebounced).on(`input.${ns}`, 'input[name][type="search"]', this.reloadDebounced);
        } else {
            $filters.on(`submit.${ns}`, this.reloadDebounced).on(`reset.${ns}`, this.reloadDebounced);
        }

        if (!options.allowNativeSubmit) {
            $filters.on(`submit.${ns}`, (e) => e.preventDefault());
        }
    }

    /**
     * Destructor
     *
     * @protected
     */
    destroy() {
        // Abort request
        if (this.xhr) {
            this.xhr.abort();
            this.xhr = null;
            this.setLoading(false, true);
        }

        // Remove event listeners
        this.$filters.off(`.${this.ns}`);
        this.$moreButton.off(`.${this.ns}`);
    }

    /*
     * List
     * ------------------------------------------------------------------------
     */

    /**
     * Load next batch of items
     */
    load() {
        if (this.loading || (this.total && this.total <= this.offset) || !this.isFiltersValid()) return;

        const options = this.options;
        const request = this.getFilterValues();
        const loadingXhrPromise = PromiseWithResolvers();
        const loadingDelayPromise = new Promise((resolve) => setTimeout(resolve, 400));

        // If we are loading first batch or filters are changed, show loading state for the list too
        this.setLoading(true, this.offset === 0);

        this.$list.trigger(EVENT_LOADING);

        this.xhr = $.ajax({
            url: options.endpoint,
            method: options.endpointMethod,
            data: request,
            dataType: options.endpointFormat,
        });

        this.xhr
            .then((response) => {
                this.handleLoadResponse(request, response);
                this.handleLoadComplete(request, response);
                loadingXhrPromise.resolve();
            })
            .catch((err) => {
                this.handleLoadComplete(request, err);
                loadingXhrPromise.resolve();
            });

        // When XHR is done and at least 200ms have passed, hide loading state
        Promise.all([loadingXhrPromise, loadingDelayPromise]).then(() => {
            this.setLoading(false, true);
        });
    }

    /**
     * Handle success and error responses
     *
     * @protected
     */
    handleLoadComplete() {
        this.xhr = null;
    }

    /**
     * Handle success response
     *
     * @param {object} response Request response
     * @protected
     */
    handleLoadResponse(request, response) {
        let $more = this.$more;
        let $list = this.$list;
        let offset = this.offset;
        let total;

        // If we loaded data starting from 0, then we want to remove old html
        const method = offset ? 'append' : 'replace';

        if ('total' in response) {
            total = this.total = response.total;
        }

        if ('data' in response && response.data) {
            // Additional global variables when rendering template
            $.fn.template.vars['request'] = request;
            $.fn.template.vars['offset'] = offset;
            this.$template.template(method, response.data);
            $.fn.template.vars['offset'] = null;
            $.fn.template.vars['request'] = null;

            // If response is an object, then count it as 1
            const count = Array.isArray(response.data) ? response.data.length : response.data ? 1 : 0;
            offset = this.offset = offset + count;

            if (!count && total && total > offset) {
                // Server-side issue, there is less data than "total"
                // Mark as if all data has been received
                offset = this.offset = total;
            } else if (typeof total === 'undefined' && count) {
                // Server didn't have 'total' in response, assume response
                // contains all results
                total = count;
            }
        }

        if (total) {
            // There are results
            this.hideEmptyMessage();

            this.$counter.template('replace', {
                total: total,
                offset: this.offset,
            });
        } else {
            // There are no results
            this.showEmptyMessage(response.message);
        }

        // Show / hide "More" button
        if (total && total > offset) {
            $more.removeClass('is-hidden');
        } else {
            $more.addClass('is-hidden');
        }

        // Trigger resize event
        $list.trigger(EVENT_LOADED).trigger('appear').trigger('resize');

        // Scroll to content
        if (method === 'replace') {
            this.scrollToList();
        }
    }

    /**
     * Toggle loading state
     *
     * @param {boolean} isLoading Loading state
     * @protected
     */
    setLoading(isLoading, includingList = false) {
        this.loading = isLoading;

        this.$moreButton.toggleClass('is-loading', isLoading);
        this.$empty.toggleClass('is-loading', isLoading);

        if (includingList) {
            this.$list.toggleClass('is-loading', isLoading);
            this.$empty.toggleClass('is-loading', isLoading);
        }
    }

    /**
     * Returns number of items from DOM elements
     *
     * @returns {number} Number of items
     * @protected
     */
    getItemCountFromDOM() {
        return this.$list.eq(0).children().not('script, .js-ajax-list-ignore').length;
    }

    /*
     * Scroll animation
     * -----------------------------------------------------------------
     */

    /**
     * Scroll to the list if it's not visible to the user
     *
     * @protected
     */
    scrollToList() {
        if (this.options.scrollToList) {
            const $list = this.$list;

            // Trigger update immediatelly since content height has changed
            // and we can't scroll down if scroller hasn't updated page height
            // and content is at the bottom of the page
            if ($.fn.scroller) {
                $('body').scroller('update');
            }

            $list.each((_index, list) => {
                const $list = $(list);

                if (list.offsetParent) {
                    // List is in the document and potentially visible to user
                    const viewportHeight = window.innerHeight;
                    const visiblePart = viewportHeight * this.options.scrollThreshold;
                    const elementMeasure = $list.pageOffset();
                    const elementBoundingBoxTop = elementMeasure.top - $(window).scrollTop();

                    if (elementMeasure.height) {
                        if (
                            // Outside the viewport below, scroll down so that content is visible
                            (elementBoundingBoxTop > viewportHeight - visiblePart) ||
                            // Outside the viewport on top, scroll to the start of the content
                            (elementBoundingBoxTop < visiblePart) * -1
                        ) {
                            setTimeout(() => {
                                const scroll = getElementScrollPosition($list);
                                $(window).scrollTo(scroll);
                            }, 60);
                        }
                    }
                }
            });
        }
    }

    /*
     * Empty message
     * ------------------------------------------------------------------------
     */

    /**
     * Hide results and show empty message
     *
     * @param {string?} message Message
     * @protected
     */
    showEmptyMessage(message) {
        const $empty = this.$empty;
        const $counter = this.$counter;
        const $list = this.$list;
        const $more = this.$more;

        $empty.removeClass('is-hidden');
        $counter.addClass('is-hidden');
        $more.addClass('is-hidden');
        $list.addClass('is-hidden');

        //
        if (message && typeof message === 'string') {
            const $message = $empty.find(this.options.emptyMessageSelector);
            $message.text(message);
        }
    }

    /**
     * Hide empty message and show results
     *
     * @protected
     */
    hideEmptyMessage() {
        const $empty = this.$empty;
        const $counter = this.$counter;
        const $list = this.$list;

        $empty.addClass('is-hidden');
        $counter.removeClass('is-hidden');
        $list.removeClass('is-hidden');
    }

    /*
     * Filters
     * ------------------------------------------------------------------------
     */

    /**
     * Returns all filter values
     * It's assumed that all filter elements are 'switches'
     *
     * @return {object} Filter values
     * @protected
     */
    getFilterValues() {
        let values = this.$filters.serializeObject();

        // Send also locale
        values.locale = $('html').attr('lang');

        // Offset
        values.offset = this.offset;

        return values;
    }

    /**
     * Returns true if all filters are valid, eg. all 'required' inputs have value
     *
     * @returns {boolean} True if filters are valid, otherwise false
     * @protected
     */
    isFiltersValid() {
        const $required = this.$filters.find('input, select, textarea').addBack('input, select, textarea').filter('[name][required]').not(':disabled');

        for (let i = 0; i < $required.length; i++) {
            const $input = $required.eq(i);

            if (!$input.val()) {
                return false;
            }
        }

        return true;
    }

    /**
     * Reload list
     * Used on filter value change
     */
    reload() {
        const filters = this.getFilterValues();
        delete filters.offset;
        delete filters.locale;

        if (!isEqual(filters, this.filterCache)) {
            this.filterCache = filters;

            if (this.loading && this.xhr) {
                this.xhr.abort();
                this.xhr = null;
                this.loading = false;
            }

            this.offset = 0;
            this.load();
        }
    }
}

$.fn.ajaxlist = createPlugin(AjaxList);
