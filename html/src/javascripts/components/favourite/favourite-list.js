import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import uniq from 'lodash/uniq';
import filter from 'lodash/filter';

import 'util/jquery/destroyed';
import InView from 'util/jquery/inview';
import manager from 'components/favourite/manager';
import 'util/template/jquery.template';

const VIEW_LIST = 'list';
const VIEW_EMPTY = 'empty';
const VIEW_LOADING = 'loading';

/**
 * List of favourite items
 */
class FavouriteList {
    static get Defaults() {
        return {
            // Endpoint to get favourited item data
            // To the endpoint is sent "ids": [] list with all favourited items and endpoint
            // returns data for items
            endpoint: '',

            // CSS selector to find list
            listSelector: '.js-favourite-list-list',

            // CSS selector to find empty view
            // It's shown when there are no favourited items
            emptySelector: '.js-favourite-list-empty',

            // CSS selector to find loading view
            // It's shown while items are loading
            loadingSelector: '.js-favourite-list-loading',

            // List, empty view and loading view when there are tabs and whole block
            // needs to be hidden instead of just lists
            wrapperListSelector: '.js-favourite-list-wrapper-list',
            wrapperEmptySelector: '.js-favourite-list-wrapper-empty',
            wrapperLoadingSelector: '.js-favourite-list-wrapper-loading',
        };
    }

    constructor($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.$container = $container;

        if (!this.options.endpoint) {
            throw new Error('FavouriteList plugin "endpoint" option is missing');
        }

        this.$empty = $container.find(this.options.emptySelector);
        this.$loading = $container.find(this.options.loadingSelector);
        this.$list = $container.find(this.options.listSelector);

        this.$wrapperEmpty = $container.find(this.options.wrapperEmptySelector);
        this.$wrapperLoading = $container.find(this.options.wrapperLoadingSelector);
        this.$wrapperList = $container.find(this.options.wrapperListSelector);

        // Fallback to container if there is no dedicated list element
        if (!this.$list.length) {
            this.$list = $container;
        }

        this.$list.template({ removeSiblings: true });

        // List of IDs already rendered, when something changes we use it to detect
        // if we should re-render
        this.renderedIds = [];

        // Loading state
        this.isLoading = false;

        $container.on('destroyed', this.destroy.bind(this));

        // When favourites items change manager will trigger 'update' function
        manager.add(this);

        // Render only when enters viewport, favourite list probably is inside the modal
        this.inview = new InView($container, {
            enter: this.render.bind(this),
        });
    }

    /**
     * Some items were favourited / unfavourited
     * This is called by manager
     * DON'T CALL DIRECTLY!!!
     *
     * @protected
     */
    update() {
        // Make sure we update the view after manager has called all other `update` functions,
        // otherwise 'favourite' plugin hasn't removed elemnets yet
        requestAnimationFrame(() => {
            this.updateView();
        });
    }

    /**
     * Reload and rerender lists
     *
     * @param {boolean} force Force list reload and rerender
     */
    render(force = false) {
        const ids = manager.getAll();

        // We are interested only in new items, when items are removed that's done by
        // favourites plugin itself, not the list.
        // To find if new items are added we take all rendered items, add all favourites items and see
        // if there is difference between that and already rendered item count
        const diff = uniq(ids.concat(this.renderedIds));
        const shouldReload = diff.length !== this.renderedIds.length;

        if (shouldReload || force === true) {
            this.load();
        } else if (!ids.length) {
            // There are favourited items, show empty message or list immediatelly
            this.renderListItems([]);
        }
    }

    /**
     * Destructor
     * Remove global event listeners, cancel timers
     *
     * @protected
     */
    destroy() {
        manager.remove(this);

        if (this.inview) {
            this.inview.destroy();
            this.inview = null;
        }
    }

    /**
     * Load data from endpoint
     *
     * @protected
     */
    load() {
        if (this.isLoading) return;
        this.isLoading = true;

        this.updateView();

        // Get list of favourited item IDs
        const ids = manager.getAll();

        $.ajax({
            url: this.options.endpoint,
            method: 'GET',
            data: {
                ids: ids,
            },
            dataType: 'json',
        })
            .then((response) => {
                this.handleLoadComplete(response);

                if (response && response.status && response.data) {
                    this.handleLoadResponse(response, ids);
                } else {
                    this.handleLoadFailure();
                }
            })
            .catch((err) => {
                this.handleLoadComplete(err);
                this.handleLoadFailure();
            });
    }

    /**
     * Request completed successfully
     *
     * @param {object} reponse Request response
     * @param {array} ids List of favourited item IDs
     * @protected
     */
    handleLoadResponse(response, ids) {
        const data = response.data;

        // Sort items in same order as they appeaer in ID list
        // (order in which they were favourited)
        if (Array.isArray(data)) {
            data.sort((itemA, itemB) => {
                const indexA = ids.findIndex((id) => id === String(itemA.id));
                const indexB = ids.findIndex((id) => id === String(itemB.id));

                return indexA > indexB ? 1 : -1;
            });
        }

        this.renderListItems(data);
    }

    /**
     * Request didn't completed or response data was malformatted
     *
     * @protected
     */
    handleLoadFailure() {
        this.renderListItems([]);
    }

    /**
     * Request completed, either successfully or not
     *
     * @protected
     */
    handleLoadComplete() {
        this.isLoading = false;
    }

    /**
     * Render list items
     *
     * @param {array} items Items
     * @protected
     */
    renderListItems(items) {
        // There can be multiple lists, empty message and loading screens, eg. one in each tab
        this.$list.each((index, list) => {
            const $list = $(list);
            const filteredItems = this.getFilteredItems(items, $list);

            $list.template('replace', filteredItems);
        });

        this.updateView();
    }

    /**
     * Show one of the views
     *
     * @protected
     */
    updateView() {
        const $listList = this.$list;
        const $emptyList = this.$empty;
        const $loadingList = this.$loading;
        const $wrapperEmpty = this.$wrapperEmpty;
        const $wrapperLoading = this.$wrapperLoading;
        const $wrapperList = this.$wrapperList;

        let totalItemCount = 0;

        // There can be multiple lists, empty message and loading screens, eg. one in each tab
        $listList.each((listIndex, list) => {
            const $list = $(list);
            const $empty = $emptyList.eq(listIndex);
            const $loading = $loadingList.eq(listIndex);
            const itemCount = this.getItemCountInListFromDOM($list);
            let view = this.isLoading ? VIEW_LOADING : itemCount ? VIEW_LIST : VIEW_EMPTY;

            if (view === VIEW_LOADING && !$loading.length) {
                // Loading view element doesn't exist, show list if there are items, otherwise empty message
                view = itemCount ? VIEW_LIST : VIEW_EMPTY;
            }

            if (view === VIEW_EMPTY && !$empty.length) {
                // There is no empty message element, show list instead
                view = VIEW_LIST;
            }

            $list.toggleClass('is-hidden', view !== VIEW_LIST);
            $empty.toggleClass('is-hidden', view !== VIEW_EMPTY);
            $loading.toggleClass('is-hidden', view !== VIEW_LOADING);

            // Save total item count to show / hide wrappers
            totalItemCount += itemCount;
        });

        // Show / hide wrapper elements
        let view = this.isLoading ? VIEW_LOADING : totalItemCount ? VIEW_LIST : VIEW_EMPTY;

        if (view === VIEW_LOADING && !$wrapperLoading.length) {
            // Loading view element doesn't exist, show list if there are items, otherwise empty message
            view = totalItemCount ? VIEW_LIST : VIEW_EMPTY;
        }

        if (view === VIEW_EMPTY && !$wrapperEmpty.length) {
            // There is no empty message element, show list instead
            view = VIEW_LIST;
        }

        $wrapperList.toggleClass('is-hidden', view !== VIEW_LIST);
        $wrapperEmpty.toggleClass('is-hidden', view !== VIEW_EMPTY);
        $wrapperLoading.toggleClass('is-hidden', view !== VIEW_LOADING);

        this.$container.trigger('appear');
    }

    /**
     * Returns list of items from the DOM
     *
     * @returns {number} Number of items from the DOM
     * @protected
     */
    getItemCountInListFromDOM($list) {
        return $list.children().not('script, .js-ajax-list-ignore').length;
    }

    /**
     * Returns items filtered by $list data-favourite-list-filter="..." filters
     *
     * @param {array} items Items
     * @param {object} $list List item
     * @protected
     */
    getFilteredItems(items, $list) {
        const filters = $list.data('favouriteListFilter');
        if (filters && typeof filters === 'object') {
            return filter(items, filters);
        } else {
            return items;
        }
    }
}

$.fn.favouriteList = createPlugin(FavouriteList);
