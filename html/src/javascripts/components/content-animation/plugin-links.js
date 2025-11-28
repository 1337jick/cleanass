import $ from 'common/jquery';
import 'util/jquery/find-element';

import PluginBase from 'components/content-animation/plugin-base';
import { KEYCODE_LEFT, KEYCODE_RIGHT, KEYCODE_HOME, KEYCODE_END } from 'components/content-animation/constants';

/**
 * Controller plugin adds methods to control content animation
 *   next() - open next slide
 *   prev() - open next slide
 */
export default class PluginLinks extends PluginBase {
    /**
     * Initialize PluginController
     */
    init() {
        this.$next = this.$container.findElement(this.options.nextSelector) || $();
        this.$prev = this.$container.findElement(this.options.prevSelector) || $();
        this.$links = this.$container.findElement(this.options.linkSelector) || $();
        this.links = this._findLinks();
        this.isTabList = !!this.$links.closest('[role="tablist"]').length;
    }

    /**
     * Find all links and create object for each
     *
     * @returns {array} Items
     * @protected
     */
    _findLinks() {
        return this.$links
            .toArray()
            .map(this._createLinkItem.bind(this))
            .filter((link) => !!link);
    }

    /**
     * Returns link id
     *
     * @param {jQuery} $link Link
     * @returns {string|number|null} Link id
     * @protected
     */
    _getLinkId($link) {
        const id = $link.data('contentAnimationId');
        if (id || id === 0) return id;

        const ariaControls = $link.attr('aria-controls');
        if (ariaControls) return ariaControls;

        const index = $link.data('contentAnimationIndex');
        if (index || index === 0) return index;

        return null;
    }

    /**
     * Create link object from element
     *
     * @param {HTMLElement} link Link
     * @returns {object} Link object
     * @protected
     */
    _createLinkItem(link) {
        const $link = $(link);
        const id = this._getLinkId($link);
        const index = this.parent.getIndex(id);

        if (index !== -1) {
            const existingItem = this.links ? this.links.find((item) => item.index === index) : null;

            if (existingItem) {
                return existingItem;
            } else {
                const item = this.items[index];
                const initialAriaExpanded = $link.attr('aria-expanded');
                const initialAriaSelected = $link.attr('aria-selected');
    
                return {
                    id: item.id,
                    index: item.index,
                    ariaId: item.ariaId,
                    $link: $link,
    
                    initialAttrs: {
                        ariaExpanded: initialAriaExpanded,
                        ariaSelected: initialAriaSelected,
                    },
                };
            }
        }
    }

    /**
     * Attach link events
     *
     * @protected
     */
    _addLinkEvents() {
        this.$links.off(`.${this.ns}`);

        if (this.options.linkEvent === 'click') {
            this.$links.on(`click.${this.ns} returnkey.${this.ns}`, this.handleLinkClick.bind(this));

            if (this.isTabList) {
                this.$links.on(`spacekey.${this.ns}`, this.handleLinkClick.bind(this)).on(`keydown.${this.ns}`, this.handleKeyDown.bind(this));
            }
        } else if (this.options.linkEvent === 'hover') {
            this.$links.on(`mouseenter.${this.ns}`, this.handleLinkMouseOver.bind(this));
            this.$links.on(`mouseleave.${this.ns}`, this.handleLinkMouseOut.bind(this));
        }
    }

    /**
     * When content animation item is added re-check links
     * This is needed because contentAnimation items can be added dynamically
     * 
     * @protected
     */
    onAdded() {
        this.$links = this.$container.findElement(this.options.linkSelector) || $();
        this.links = this._findLinks();
    }

    /**
     * Enable plugin
     */
    enable() {
        this.$next.on(`click.${this.ns} returnkey.${this.ns}`, this.next.bind(this));
        this.$prev.on(`click.${this.ns} returnkey.${this.ns}`, this.prev.bind(this));

        this._addLinkEvents();

        // Update
        this.updateLinks(this.parent.getActiveItemId());
    }

    /**
     * Disable plugin
     */
    disable() {
        this.$links.add(this.$next, this.$prev).off(`.${this.ns}`);
        this.resetLinks();
    }

    /**
     * Open next item
     */
    next() {
        const count = this.items.length;
        const nextIndex = (this.parent.getIndex() + 1) % count;
        const nextId = this.items[nextIndex].id;

        if (!this.parent.isItemAnimating(nextId)) {
            this.parent.openByIndex(nextIndex, { direction: 1 });
        }
    }

    /**
     * Open previous item
     */
    prev() {
        const count = this.items.length;
        const prevIndex = (this.parent.getIndex() + count - 1) % count;
        const prevId = this.items[prevIndex].id;

        if (!this.parent.isItemAnimating(prevId)) {
            this.parent.openByIndex(prevIndex, { direction: -1 });
        }
    }

    /**
     * Handle link click
     * Open content by id or index
     *
     * @param {object} event Event
     * @protected
     */
    handleLinkClick(event) {
        const $target = $(event.currentTarget);
        const id = $target.data('contentAnimationId');
        const index = $target.data('contentAnimationIndex');
        const controls = $target.attr('aria-controls');

        if (id || id === 0) {
            this.parent.open(id);
            event.preventDefault();
        } else if (typeof index === 'number' && !isNaN(index)) {
            this.parent.openByIndex(index);
            event.preventDefault();
        } else if (controls) {
            this.parent.openByAriaId(controls);
            event.preventDefault();
        }
    }

    /**
     * On keydown if links are inside tablist move focus to next / previous items
     *
     * @see https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/tablist_role
     * @param {object} event Event
     * @protected
     */
    handleKeyDown(event) {
        if (this.isTabList) {
            const links = this.links;
            let nextIndex = -1;

            if (event.which === KEYCODE_LEFT || event.which === KEYCODE_RIGHT) {
                // Focus nexet or previous item
                const direction = event.which === KEYCODE_LEFT ? -1 : 1;
                const link = event.target;
                const index = links.findIndex(({ $link }) => $link.get(0) === link);

                if (index !== -1) {
                    nextIndex = (index + direction + links.length) % links.length;
                }
            } else if (event.which === KEYCODE_HOME) {
                // Focus first item
                nextIndex = 0;
            } else if (event.which === KEYCODE_END) {
                // Focus last item
                nextIndex = this.links.length - 1;
            }

            if (nextIndex !== -1) {
                links[nextIndex].$link.focus();
                event.preventDefault();
            }
        }
    }

    /**
     * Handle link mouse over
     * Open content by id or index
     *
     * @param {object} event Event
     * @protected
     */
    handleLinkMouseOver(event) {
        const $target = $(event.currentTarget);
        const id = $target.data('contentAnimationId');
        const index = $target.data('contentAnimationIndex');

        if (id || id === 0) {
            this.parent.open(id);
        }
        if (typeof index === 'number' && !isNaN(index)) {
            this.parent.openByIndex(index);
        }
    }

    /**
     * Handle link mouse out
     * Close content
     *
     * @protected
     */
    handleLinkMouseOut() {
        const id = this.options.linkHoverDefault;

        if (id || id === 0) {
            this.parent.open(id);
        } else if (this.options.animations.hide) {
            // Hide content, but only if we have a "hide" animation
            // because when changing items we use "changeHide", but when hiding
            // we use "hide"
            this.parent.open(null);
        }
    }

    /**
     * When item is opened update links
     *
     * @param {string} id Item id
     * @param {object} [data] Optional data, eg. { direction: 1 | -1 }
     */
    open(id) {
        this.updateLinks(id);
    }

    /**
     * Update link class and aria attributes
     *
     * @param {string} id Item id
     * @protected
     */
    updateLinks(id) {
        const activeClassName = this.options.linkActiveClassName;
        const withAria = this.options.aria;
        const index = this.parent.getIndex(id);
        const ariaId = this.parent.getAriaId(id);

        if (activeClassName || withAria) {
            const links = this.links;
            
            for (let i = 0; i < links.length; i++) {
                const link = links[i];
                const isActive = ((id || id === 0) && link.id === id) || link.index === index || link.ariaId === ariaId;

                if (activeClassName) {
                    link.$link.toggleClass(activeClassName, isActive);
                }
                if (withAria) {
                    if (link.$link.attr('aria-controls')) {
                        link.$link.attr('aria-expanded', isActive ? 'true' : 'false');
                        link.$link.removeAttr('aria-selected');
                    } else {
                        link.$link.attr('aria-selected', isActive ? 'true' : 'false');
                        link.$link.removeAttr('aria-expanded');
                    }
                }
            }
        }
    }

    /**
     * Reset links to initial state
     * @protected
     */
    resetLinks() {
        this.links.forEach((link) => {
            link.$link.attr('aria-expanded', link.initialAttrs.ariaExpanded);
            link.$link.attr('aria-selected', link.initialAttrs.ariaSelected);
        });
    }

    /**
     * When options change
     * @param {*} keys
     */
    onOptionsChange(keys) {
        if (keys.includes('linkEvent')) {
            this._addLinkEvents();
        }
    }
}
