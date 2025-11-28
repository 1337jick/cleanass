import $ from 'common/jquery';
import responsive from 'util/responsive';
import createPlugin from 'jquery-plugin-generator';
import isBot from 'util/detect-bot';

import 'util/jquery/inview';
import 'util/animation/jquery.transition';
import 'components/jquery.transition-sequences';
import getAttributeValue from 'util/animation/reveal/get-attribute-value';

const ATTRIBUTE_ANIMATION = 'data-reveal';
const ATTRIBUTE_ANIMATION_OLD = 'data-reveal-old';
const ATTRIBUTE_GROUP_ANIMATION = 'data-reveal-group';
const ATTRIBUTE_DELAY = 'data-reveal-delay';
const ATTRIBUTE_STAGGER = 'data-reveal-stagger';
const ATTRIBUTE_DISTANCE = 'data-reveal-distance';
const ATTRIBUTE_THRESHOLD = 'data-reveal-threshold';
const ATTRIBUTE_REPEAT = 'data-reveal-repeat';
const ATTRIBUTE_VISIBLE = 'data-reveal-visible';
const ATTRIBUTE_DURATION = 'data-reveal-duration';

// Prevent elements from being hidden if we won't be using animation
if (isBot()) {
    $(document.documentElement).addClass('js-no-reveal');
}

/**
 * Declaritive reveal animations using `data-reveal` HTML attribute
 *
 * Animation name is one of the animation defined in jquery.transition-sequences.js
 * or animation name list. If animation doesn't exist in sequence list it will
 * be automatically generated
 *
 * It's prefered to add $.fn.reveal plugin to the document body
 *
 * @example
 *     <body data-plugin="reveal">
 *         <div data-reveal="slide-in">...</div>
 *         <div data-reveal="fade-in slow">...</div>
 *     </body>
 *
 * @example Single element animation
 *     <div data-reveal="slide-in" data-reveal-delay="200">...</div>
 *
 * @example Single element animation using stagger instead of a delay
 *     <div data-reveal="slide-in" data-reveal-stagger="1">...</div>
 *
 * @example Multiple element animation when group becomes visible
 *     <div data-reveal-group data-reveal-group-delay="500">
 *         <div data-reveal="slide-in">...</div>
 *         <div data-reveal="slide-in" data-reveal-delay="100">...</div> <!-- 500 + 100 delay -->
 *         <div data-reveal="slide-in" data-reveal-delay="200">...</div> <!-- 500 + 200 delay -->
 *     </div>
 *
 * @example Reveal group, but only for specific breakpoint
 *     <div data-reveal-group="md-up">
 *         <div data-reveal="slide-in">...</div>
 *     </div>
 */

class Reveal {
    static get Defaults() {
        return {
            // IntersectionObserver margin, default distance from group to the viewport.
            // In HTML: data-reveal-group-distance="-100"
            groupDistance: '0px 0px -100px 0px',

            // IntersectionObserver margin, default distance from element to the viewport.
            // In HTML: data-reveal-element-distance="-100"
            elementDistance: '0px 0px -100px 0px',

            // IntersectionObserver threshold, % of group which needs to be visible to be considered in viewport
            // In HTML: data-reveal-group-threshold="0.5"
            groupThreshold: 0.5,

            // IntersectionObserver threshold, % of element which needs to be visible to be considered in viewport
            // In HTML: data-reveal-element-threshold="0"
            elementThreshold: 0,

            // Delay before start of animation in ms, multiplied by `data-reveal-stagger` attribute values
            // In HTML: data-reveal-stagger-delay="180"
            staggerDelay: 180,

            // Additional delay to all elements, in md
            // In HTML: data-reveal-delay="30"
            delay: 30,

            // Media query
            // In HTML: data-reveal-enable-mq="md-up"
            enableMq: 'md-up',
        };
    }

    constructor($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.$container = $container;
        this.update();
    }

    /**
     * Recheck for elements with `data-reveal` attribute and animate them
     * when needed
     */
    update() {
        // Don't use animation if search engine is crawling
        if (isBot()) return;

        this.updateWhenReady();
    }

    /**
     * Recheck for elements, but wait for fonts to be loaded first
     * @protected
     */
    updateWhenReady() {
        if ($.fontsready) {
            $.fontsready.then(this.refresh.bind(this));
        } else {
            this.refresh();
        }
    }

    /**
     * Recheck for elements with `data-reveal` attribute
     * @protected
     */
    refresh() {
        const $container = this.$container;

        if (!this.options.enableMq || responsive.matches(this.options.enableMq)) {
            // Find all groups
            const $groups = $container
                .find(`[${ATTRIBUTE_GROUP_ANIMATION}]`)
                .addBack(`[${ATTRIBUTE_GROUP_ANIMATION}]`)
                .filter((_index, group) => {
                    // If attribute has value `data-reveal-group="md-up"`, then make sure
                    // that breakpoint matches
                    const attrValue = $(group).attr(ATTRIBUTE_GROUP_ANIMATION);
                    return !attrValue || responsive.matches(attrValue);
                });

            $groups.each((_index, element) => {
                this.attachGroup($(element));
            });

            // Find all elements which are not inside the groups
            $container
                .find(`[${ATTRIBUTE_ANIMATION}]`)
                .addBack(`[${ATTRIBUTE_ANIMATION}]`)
                .filter((_index, group) => {
                    return !$(group).closest($groups).length;
                })
                .each((_index, element) => {
                    this.attachElement($(element));
                });
        } else {
            // Only first level, ignore those which are inside another data-plugin="reveal"
            const $ignore = $container.find(`[data-plugin~="reveal"][${ATTRIBUTE_ANIMATION}], [data-plugin~="reveal"] [${ATTRIBUTE_ANIMATION}]`);

            // Prevent invisible content when switching from 'xs' / 'sm' to 'md' or larger
            $container.find(`[${ATTRIBUTE_ANIMATION}]`).not($ignore).each(function () {
                // Save attribute value into old and remove it
                $(this).attr(ATTRIBUTE_ANIMATION_OLD, $(this).attr(ATTRIBUTE_ANIMATION));
                $(this).removeAttr(ATTRIBUTE_ANIMATION);
            });
        }
    }

    /**
     * Attach listeners to the group
     *
     * @param {object} $group Group element
     * @protected
     */
    attachGroup($group) {
        const distance = getAttributeValue($group, ATTRIBUTE_DISTANCE, this.options.groupDistance);
        const threshold = getAttributeValue($group, ATTRIBUTE_THRESHOLD, this.options.groupThreshold);
        const repeat = getAttributeValue($group, ATTRIBUTE_REPEAT, false);
        const inview = $group.inview('instance');

        if (!inview) {
            $group.inview({
                distance: distance,
                threshold: threshold,
                enter: this.animateGroup.bind(this),
                leave: repeat ? this.hideGroup.bind(this) : null,
                overshoot: !repeat ? this.showGroup.bind(this) : null,
                destroyOnEnter: !repeat,
                destroyOnOvershoot: !repeat,
            });
        }
    }

    /**
     * Attach listeners to the element
     *
     * @param {object} $group Element
     * @protected
     */
    attachElement($element) {
        const distance = getAttributeValue($element, ATTRIBUTE_DISTANCE, this.options.elementDistance);
        const threshold = getAttributeValue($element, ATTRIBUTE_THRESHOLD, this.options.elementThreshold);
        const repeat = getAttributeValue($element, ATTRIBUTE_REPEAT, false);
        const inview = $element.inview('instance');

        if (!inview) {
            $element.inview({
                distance: distance,
                threshold: threshold,
                enter: this.animateElement.bind(this),
                leave: repeat ? this.hideElement.bind(this) : null,
                overshoot: !repeat ? this.showElement.bind(this) : null,
                destroyOnEnter: !repeat,
                destroyOnOvershoot: !repeat,
            });
        }
    }

    /**
     * Animate group of elements
     *
     * @param {object} $group Group element
     * @param {boolean} [immediate=false] Don't animate, change state immediatelly
     * @protected
     */
    animateGroup($group, immediate = false) {
        const $elements = $group.find(`[${ATTRIBUTE_ANIMATION}]`);
        const delay = getAttributeValue($group, ATTRIBUTE_DELAY, this.options.delay);
        const repeat = getAttributeValue($group, ATTRIBUTE_REPEAT, false);
        const groupOptions = { delay, repeat };

        $elements.each((_index, element) => {
            this.animateElement($(element), groupOptions, immediate);
        });
    }

    /**
     * Hide group of elements after leave
     *
     * @param {object} $group Group element
     * @protected
     */
    hideGroup($group) {
        const $elements = $group.find(`[${ATTRIBUTE_ANIMATION}]`);
        $elements.removeAttr(ATTRIBUTE_VISIBLE);
    }

    /**
     * Show group during scroll overshoot
     *
     * @param {object} $group Group element
     * @protected
     */
    showGroup($group) {
        this.animateGroup($group, true);
    }

    /**
     * Animate single element
     *
     * @param {object} $element Element
     * @param {object} groupOptions Group animation options
     * @param {boolean} [immediate=false] Don't animate, change state immediatelly
     * @protected
     */
    animateElement($element, groupOptions = {}, immediate = false) {
        const animation = getAttributeValue($element, ATTRIBUTE_ANIMATION, '');
        const itemDelay = getAttributeValue($element, ATTRIBUTE_DELAY, this.options.delay);
        const itemDuration = getAttributeValue($element, ATTRIBUTE_DURATION, this.options.duration);
        const itemStagger = getAttributeValue($element, ATTRIBUTE_STAGGER, 0) * this.options.staggerDelay;
        const itemRepeat = getAttributeValue($element, ATTRIBUTE_REPEAT, false);

        const delay = (groupOptions.delay || 0) + itemDelay + itemStagger;

        // Show lazy loaded images instantly
        if ($.fn.lazy) {
            const $images = $element.find('img[data-plugin*="lazy"]').addBack('img[data-plugin*="lazy"]');
            $images.lazy('show');
        }

        if (groupOptions.repeat || itemRepeat) {
            $element.attr(ATTRIBUTE_VISIBLE, true);
        }

        // Run all animations
        const animationSequence = animation.split(' ').concat([
            {
                delay: immediate ? 0 : delay,
                duration: immediate ? 0 : itemDuration,
                before() {
                    if (!groupOptions.repeat && !itemRepeat) {
                        // Save attribute value into old and remove it
                        $element.attr(ATTRIBUTE_ANIMATION_OLD, $element.attr(ATTRIBUTE_ANIMATION));
                        $element.removeAttr(ATTRIBUTE_ANIMATION);
                    }
                }
            },
        ]);

        $element.transitionstop(() => {
            $element.transition.apply($element, animationSequence);
        });
    }

    /**
     * Show element immediatelly if user has scrolled past it
     *
     * @param {object} $element Element
     * @param {object} groupOptions Group animation options
     * @protected
     */
    showElement($element, groupOptions = {}) {
        this.animateElement($element, groupOptions, true);
    }

    /**
     * Hide element after it's not visible anymore
     * Applies to element which animations are repeated
     *
     * @param {object} $element Element
     * @protected
     */
    hideElement($element) {
        $element.removeAttr(ATTRIBUTE_VISIBLE);
    }
}

$.fn.reveal = createPlugin(Reveal, {
    api: ['instance', 'update'],
});

/**
 * Reset animations for element and its children
 */
$.fn.revealReset = function () {
    // Don't use animation if search engine is crawling
    if (isBot()) return;

    const selector = `[${ATTRIBUTE_ANIMATION_OLD}]`;
    let $plugins = $();

    this.find(selector)
        .addBack(selector)
        .each(function () {
            $(this).attr(ATTRIBUTE_ANIMATION, $(this).attr(ATTRIBUTE_ANIMATION_OLD));
        });

    // Call 'reveal' plugin again
    this.each(function () {
        let $element = $(this);

        while ($element.length && !$.app.hasPluginDefined($element, 'reveal') && !$element.reveal('instance')) {
            $element = $element.parent();
        }

        if ($element.length) {
            $plugins = $plugins.add($element);

            if ($plugins.length === 1) {
                requestAnimationFrame(() => {
                    $plugins.reveal('update');
                });
            }
        }
    });

    return this;
};
