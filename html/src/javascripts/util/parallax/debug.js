/* global process */
import $ from 'common/jquery';
import Parallax from 'util/parallax/index';
import map from 'lodash/map';
import uiEventQueue from 'util/parallax/queue';
import namespace from 'util/namespace';
import * as easings from 'util/animation/easings';
import { processProperty } from 'util/parallax/process-properties';

if (process.env.NODE_ENV === 'development') {
    const REGEX_NUMBERS = /([0-9]+.[0-9]+|.[0-9]+|[0-9]+|NaN|Infinity)/g;

    const decoColor = (text, name) => {
        return `<span class="dbg-color-${name}">${text}</span>`;
    };
    const decoAttr = (attrName, attrValue) => {
        if (typeof attrValue !== 'undefined') {
            return decoColor(' ' + attrName + '=', 'tagAttr') + decoColor('"' + attrValue + '"', 'text');
        } else {
            return '';
        }
    };
    const decoTag = ($element) => {
        if ($element && $element.length) {
            const tagName = $element.get(0).localName;
            let className = $element.attr('class');
            const id = $element.attr('id');
            const parentId = $element.closest('[id]').attr('id');

            if (className && className.length > 60) {
                className = className.substring(0, 60) + '...';
            }

            if (id || !parentId) {
                return `${decoColor('&lt;' + tagName, 'tag')}${decoAttr('id', id)}${decoAttr('class', className)}${decoColor('&gt;', 'tag')}`;
            } else {
                return `${decoColor('#' + parentId, 'tag')} ${decoColor('&lt;' + tagName, 'tag')}${decoAttr('class', className)}${decoColor('&gt;', 'tag')}`;
            }
        } else {
            return '<span class="dbg-color-valueNegative">null</span>';
        }
    };

    Parallax.Debug = class ParallaxDebug {
        static getDebugContainer() {
            let $container = ParallaxDebug.$debugContainer;

            if (!$container) {
                $container = ParallaxDebug.$debugContainer = $(`
                    <div class="dbg-container"></div>
                `).appendTo(document.body);

                import('./debug.css').then((content) => {
                    $(`<style>${content.default}</style>`).appendTo(document.body);
                });
            }

            return $container;
        }

        constructor(parent) {
            this.parent = parent;
            this.update = this.update.bind(this);
            this.updateDebugProps = this.updateDebugProps.bind(this);
            this.namespace = namespace();

            this.$scrollParent = parent.$container.parent().scrollParent();
            this.$debug = null;
            this.$tag = null;

            this.$enabled = null;
            this.isEnabled = false;

            this.$inview = null;
            this.inView = false;

            this.$scroll = null;

            this.$groups = null;
            this.groups = [];

            this.isError = false;
            this.isMeasureError = false;
            this.isCollapsed = false;
            this.isOrderSet = false;

            this.loadState();
            this.create();

            if (this.isCollapsed) {
                this.updateAccordionUI();
            }

            uiEventQueue.add(uiEventQueue.QUEUE_MEASURE, this.update);
            uiEventQueue.add(uiEventQueue.QUEUE_MEASURE, this.updateDebugProps);
            uiEventQueue.add(uiEventQueue.QUEUE_APPLY, this.update);
            requestAnimationFrame(this.update);

            parent.$container.on('destroy', this.destroy.bind(this));
        }

        /**
         * Get order based on DOM position
         * @protected
         */
        getOrder () {
            const min = this.getDebugGroups().reduce((min, group) => {
                return Math.min(min, group.constraints ? group.constraints.from : 0);
            }, Number.MAX_SAFE_INTEGER);

            return min;
        }

        /**
         * Create debug screen
         */
        create() {
            const $container = this.parent.$container;
            const $debug = (this.$debug = $(`
                <div class="dbg-item dbg-text" style="order: ${this.getOrder()};">
                    <div class="dbg-item__header">
                        <div class="dbg-item__header__tag js-debug-tag">
                            <span class="js-debug-progress dbg-item__header__tag__progress"></span>
                            ${ decoTag($container) }
                        </div>
                        <div class="dbg-accordion-heading js-debug-accordion-heading">
                            <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M25 22L20 17L15 22" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                            </svg>
                        </div>
                    </div>
                    <div class="js-debug-accordion-content dbg-accordion-content">
                        <div class="dbg-accordion-content__wrapper">
                            <div class="dbg-value">
                                <span class="dbg-value__label">Enabled:</span>
                                <span class="dbg-color-valueNegative dbg-value__value js-debug-enabled">false</span>
                            </div>
                            <div class="js-debug-prop-content">
                                <div class="dbg-value">
                                    <span class="dbg-value__label">InView:</span>
                                    <span class="dbg-color-valueNegative dbg-value__value js-debug-inview">false</span>
                                </div>
                                <div class="dbg-value">
                                    <span class="dbg-value__label">Scroll:</span>
                                    <span class="dbg-color-valuePostfix dbg-value__value""><span class="dbg-color-value js-debug-scroll">0</span>px</span>
                                </div>
                            </div>
                        </div>
                        <div class="js-debug-groups"></div>
                    </div>
                </div>
            `).appendTo(ParallaxDebug.getDebugContainer()));

            this.$tag = $debug.find('.js-debug-tag');
            this.$enabled = $debug.find('.js-debug-enabled');
            this.$inview = $debug.find('.js-debug-inview');
            this.$scroll = $debug.find('.js-debug-scroll');
            this.$propContent = $debug.find('.js-debug-prop-content');
            this.$groups = $debug.find('.js-debug-groups');
            this.$accordionHeading = $debug.find('.js-debug-accordion-heading');
            this.$accordionContent = $debug.find('.js-debug-accordion-content');
            this.$progress = $debug.find('.js-debug-progress');

            this.$accordionHeading.on('click', this.toggleAccordion.bind(this));

            this.$tag.on('click', this.scrollTo.bind(this, this.parent.$container)).on('mouseenter', this.highlight.bind(this, this.parent.$container)).on('mouseleave', this.unhighlight.bind(this, this.parent.$container));
        }

        getDebugGroups() {
            const groups = this.parent.groups || [];
            if (this.parent.options.debug) {
                return groups;
            } else {
                return groups.filter((group) => group.isGroupDebug());
            }
        }

        createGroups() {
            const parentGroups = this.getDebugGroups();

            this.$groups.empty();
            this.groups = [];

            parentGroups.forEach((group) => {
                const $group = $(`
                    <div>
                        <div class="dbg-group">
                            <div class="dbg-group__title ${group.patternName ? 'dbg-group__title--pattern' : ''} ${group.isError ? 'dbg-group__title--error' : ''} js-debug-group-title">
                                ${group.patternName}
                            </div>
                            <div class="dbg-value">
                                <span class="dbg-value__label">Measure:</span>
                                ${ group.$measure ? `<span class="js-debug-group-measure dbg-value__element">${ decoTag(group.$measure) }</span>` : '' }
                            </div>
                            <div class="dbg-value">
                                <span class="dbg-value__label">Enabled:</span>
                                <span class="dbg-color-valueNegative dbg-value__value js-debug-group-enabled">false</span>
                            </div>
                            <div class="js-debug-group-content">
                                <div class="dbg-value">
                                    <span class="dbg-value__label">Clamp:</span>
                                    <input class="dbg-value__checkbox js-debug-group-scroll-clamp" type="checkbox" />
                                </div>
                                <div class="dbg-value">
                                    <span class="dbg-value__label">Easing:</span>
                                    <select class="dbg-value__input js-debug-group-easing">
                                        <option value="">none</option>
                                        ${Object.keys(easings)
                                            .map((name) => `<option value="${name}">${name}</option>`)
                                            .join('')}
                                        <option value="custom" disabled>custom</option>
                                    </select>
                                </div>
                                <div class="dbg-value">
                                    <span class="dbg-value__label js-debug-group-scroll-from-label">Scroll from:</span>
                                    <span class="dbg-color-valuePostfix dbg-value__value"><span class="dbg-color-value js-debug-group-scroll-from">0</span>px</span>
                                </div>
                                <div class="dbg-value">
                                    <span class="dbg-value__label js-debug-group-scroll-to-label">Scroll to:</span>
                                    <span class="dbg-color-valuePostfix dbg-value__value"><span class="dbg-color-value js-debug-group-scroll-to">0</span>px</span>
                                </div>
                                <div class="dbg-value">
                                    <span class="dbg-value__label js-debug-group-position-label">Position:</span>
                                    <span class="dbg-value__value dbg-color-value js-debug-group-position">0</span>
                                </div>
                                <div class="dbg-value">
                                    <span class="dbg-value__label js-debug-group-position-eased-label">Position + easing:</span>
                                    <span class="dbg-value__value dbg-color-value js-debug-group-position-eased">0</span>
                                </div>

                                <div class="js-debug-props"></div>

                                <div class="js-debug-group-css" style="margin: 10px 0 0;"></div>
                            </div>
                        </div>
                    </div>
                `).appendTo(this.$groups);

                const $easing = $group.find('.js-debug-group-easing');
                $easing.on('change', this.updateGroupEasing.bind(this, group));

                const $clamp = $group.find('.js-debug-group-scroll-clamp');
                $clamp.on('change', this.updateClamp.bind(this, group));

                const $props = $group.find('.js-debug-props');
                $props.on('change input', 'input, select', this.updatePropsValues.bind(this, group));
                $props.on('click', '.js-debug-props-point', this.scrollToPoint.bind(this));

                const $measure = $group.find('.js-debug-group-measure');
                $measure.on('click', this.scrollTo.bind(this, group.$measure)).on('mouseenter', this.highlight.bind(this, group.$measure)).on('mouseleave', this.unhighlight.bind(this, group.$measure));

                this.groups.push({
                    $element: $group,
                    $easing: $easing,
                    easingName: null,
                    $title: $group.find('.js-debug-group-title'),
                    error: group.isError,
                    $enabled: $group.find('.js-debug-group-enabled'),
                    $content: $group.find('.js-debug-group-content'),
                    enabled: false,
                    $clamp: $clamp,
                    clamp: false,
                    $scrollFrom: $group.find('.js-debug-group-scroll-from'),
                    $scrollFromLabel: $group.find('.js-debug-group-scroll-from-label'),
                    scrollFrom: 0,
                    $scrollTo: $group.find('.js-debug-group-scroll-to'),
                    $scrollToLabel: $group.find('.js-debug-group-scroll-to-label'),
                    scrollTo: 0,
                    $position: $group.find('.js-debug-group-position'),
                    $positionLabel: $group.find('.js-debug-group-position-label'),
                    $positionEased: $group.find('.js-debug-group-position-eased'),
                    $positionEasedLabel: $group.find('.js-debug-group-position-eased-label'),
                    positionEased: -1,
                    position: -1,
                    $css: $group.find('.js-debug-group-css'),
                    $props: $props,
                    $propsProgress: null,
                    isMeasureError: false,
                });
            });
        }

        updateGroupEasing(group, event) {
            group.easing = event.target.value;
            this.parent.update();
        }

        updateClamp(group, event) {
            group.clamp = event.target.checked;
            this.parent.update();
        }

        isInvalidGroup (group) {
            return group.isError || !group.constraints || (group.constraints.from <= 0 && group.constraints.to === 0) || (group.constraints.from === group.constraints.to) || group.positionCache === Number.POSITIVE_INFINITY || isNaN(group.positionCache);
        }

        /**
         * Update info
         */
        update() {
            if (!this.parent.$container || !document.body.contains(this.parent.$container.get(0))) {
                this.destroy();
                return;
            }

            if (!this.isOrderSet) {
                this.isOrderSet = true;
                this.$debug.css('order', this.getOrder());
            }

            const parentGroups = this.getDebugGroups();
            const scroll = this.parent.smoothScroll ? this.parent.smoothScroll.get(0) : this.parent.scroll;

            if (parentGroups.length !== this.groups.length) {
                this.createGroups();
            }

            // Check if any of the groups hasan error
            const isMeasureError = !!parentGroups.find(this.isInvalidGroup);

            if (this.isMeasureError !== isMeasureError) {
                this.isMeasureError = isMeasureError;
                this.$tag.toggleClass('dbg-item__header__tag--error', isMeasureError);
            }
            if (this.isEnabled !== this.parent.isEnabled || this.inView !== this.parent.inView) {
                this.$tag.toggleClass('dbg-item__header__tag--active', this.parent.isEnabled && this.parent.inView);
            }

            if (this.isEnabled !== this.parent.isEnabled) {
                this.isEnabled = this.parent.isEnabled;
                this.$enabled.text(this.isEnabled ? 'true' : 'false');
                this.$enabled.toggleClass('dbg-color-valueNegative', !this.isEnabled);
                this.$enabled.toggleClass('dbg-color-valuePositive', this.isEnabled);
                this.$propContent.css('display', this.isEnabled ? 'block' : 'none');
                this.$groups.css('display', this.isEnabled ? 'block' : 'none');
            }
            if (this.inView !== this.parent.inView) {
                this.inView = this.parent.inView;
                this.$inview.toggleClass('dbg-color-valuePositive', this.inView);
                this.$inview.toggleClass('dbg-color-valueNegative', !this.inView);
                this.$inview.text(this.inView ? 'true' : 'false');
            }

            if (this.parent.smoothScroll) {
                this.$scroll.text(`${scroll.toFixed(0)} (${this.parent.scroll.toFixed(0)})`);
            } else {
                this.$scroll.text(scroll.toFixed(0));
            }

            const progress = parentGroups.reduce((acc, group) => {
                return acc * group.position / parentGroups.length;
            }, 1);
            this.$progress.css('transform', `scaleX(${ progress })`);

            parentGroups.forEach((group, index) => {
                const debugGroup = this.groups[index];
                const isMeasureError = this.isInvalidGroup(group);

                debugGroup.$position.text(group.positionCache.toFixed(3));

                if (debugGroup.error !== group.isError) {
                    debugGroup.error = group.isError;
                    debugGroup.$title.toggleClass('dbg-group__title--error', group.isError);
                }

                if (debugGroup.isMeasureError !== isMeasureError) {
                    debugGroup.isMeasureError = isMeasureError;

                    debugGroup.$scrollFromLabel.toggleClass('dbg-color-error', !!isMeasureError);
                    debugGroup.$scrollFrom.toggleClass('dbg-color-error', !!isMeasureError);
                    debugGroup.$scrollToLabel.toggleClass('dbg-color-error', !!isMeasureError);
                    debugGroup.$scrollTo.toggleClass('dbg-color-error', !!isMeasureError);

                    debugGroup.$positionLabel.toggleClass('dbg-color-error', !!isMeasureError);
                    debugGroup.$position.toggleClass('dbg-color-error', !!isMeasureError);
                    debugGroup.$positionEasedLabel.toggleClass('dbg-color-error', !!isMeasureError);
                    debugGroup.$positionEased.toggleClass('dbg-color-error', !!isMeasureError);
                }

                if (debugGroup.positionEased !== group.position) {
                    debugGroup.$positionEased.text(typeof group.position === 'number' ? group.position.toFixed(3) : group.position);
                    debugGroup.$css.html(`
                        ${map(group.interpolationCache, (value, prop) => {
                            value = String(value).replace(REGEX_NUMBERS, (number) => `<span class="dbg-color-value">${number}</span>`);
                            return `
                                <div class="dbg-output">
                                    <div>${prop}:</div>
                                    <div class="dbg-output__value">${value};</div>
                                </div>
                            `;
                        }).join('')}
                    `);
                }

                if (debugGroup.position !== group.positionCache) {
                    debugGroup.position = group.positionCache;
                }

                if (debugGroup.easingName !== group.easingName) {
                    debugGroup.easingName = group.easingName;

                    const easingName = group.easingName in easings ? group.easingName : group.easingName ? 'custom' : '';
                    debugGroup.$easing.val(easingName);
                }

                if (debugGroup.clamp !== group.clamp) {
                    debugGroup.clamp = group.clamp;
                    debugGroup.$clamp.prop('checked', group.clamp);
                }

                if (debugGroup.isEnabled !== group.isEnabled) {
                    debugGroup.isEnabled = group.isEnabled;

                    debugGroup.$enabled.toggleClass('dbg-color-valuePositive', group.isEnabled);
                    debugGroup.$enabled.toggleClass('dbg-color-valueNegative', !group.isEnabled);
                    debugGroup.$enabled.text(group.isEnabled ? 'true' : 'false');
                    debugGroup.$content.css('display', group.isEnabled ? 'block' : 'none');
                }

                if (group.constraints && debugGroup.scrollFrom !== group.constraints.from) {
                    debugGroup.scrollFrom = group.constraints.from;
                    debugGroup.$scrollFrom.text(group.constraints.from.toFixed(0));
                }
                if (group.constraints && debugGroup.scrollTo !== group.constraints.to) {
                    debugGroup.scrollTo = group.constraints.to;
                    debugGroup.$scrollTo.text(group.constraints.to.toFixed(0));
                }

                // Per property progress
                if (debugGroup.$propsProgress) {
                    debugGroup.$propsProgress.each((index, element) => {
                        const point = group.points[index];
                        const prevPoint = group.points[index - 1];
                        const nextPoint = group.points[index + 1];
                        const isFirst = index === 0;
                        const isLast = index === debugGroup.$propsProgress.length - 1;
                        let progress = 0;
                        let pointProgress = false;

                        if (isFirst) {
                            const scrollFrom = point.scroll;
                            const scrollTo = (point.scroll + nextPoint.scroll) / 2;
                            progress = Math.max(0, Math.min(1, (scroll - scrollFrom) / Math.max(1, scrollTo - scrollFrom)));
                            pointProgress = progress > 0;
                        } else if (isLast) {
                            const scrollFrom = (prevPoint.scroll + point.scroll) / 2;
                            const scrollTo = point.scroll;
                            progress = Math.max(0, Math.min(1, (scroll - scrollFrom) / Math.max(1, scrollTo - scrollFrom)));
                            pointProgress = progress === 1;
                        } else {
                            const scrollFrom = (prevPoint.scroll + point.scroll) / 2;
                            const scrollMid = point.scroll;
                            const scrollTo = (point.scroll + nextPoint.scroll) / 2;

                            const progressBefore = Math.max(0, Math.min(1, (scroll - scrollFrom) / Math.max(1, scrollMid - scrollFrom))) * 0.5;
                            const progressAfter = Math.max(0, Math.min(1, (scroll - scrollMid) / Math.max(1, scrollTo - scrollMid))) * 0.5;
                            progress = progressBefore + progressAfter;
                            pointProgress = progressBefore === 0.5;
                        }

                        // Point style
                        const pointElement = debugGroup.$propsPoints.get(index);
                        if (pointElement) {
                            pointElement.classList.toggle('dbg-properties__point--active', !!pointProgress);
                        }

                        element.style.transform = `scaleY(${ progress })`;
                    });
                }
            });
        }

        updateDebugProps() {
            const parentGroups = this.getDebugGroups();

            parentGroups.forEach((group, index) => {
                const debugGroup = this.groups[index];
                if (!debugGroup) return;

                const points = group.points || [];
                let html = '';

                for (let i = 0; i < points.length; i++) {
                    const point = points[i];
                    const isFirst = i === 0;
                    const isLast = i === points.length - 1;

                    html += `
                        <div class="dbg-properties">
                            <span class="dbg-properties__progress ${isFirst ? 'dbg-properties__progress--first' : ''} ${isLast ? 'dbg-properties__progress--last' : ''} js-debug-props-progress" data-index="${i}"></span>
                            <span class="dbg-properties__point js-debug-props-point" data-group-index="${index}" data-point-index="${i}"></span>
                            <div class="dbg-value">
                                <label class="dbg-value__label" style="padding-top: 2px; width: calc(40% - 5px);">View - Element</label>
                                <input class="dbg-value__input dbg-value__input--narrow" type="text" value="${point.viewport * 100}" name="viewport" data-index="${i}" />
                                <label class="dbg-value__label" style="padding-top: 2px;">-</label>
                                <input class="dbg-value__input dbg-value__input--narrow" type="text" value="${point.element * 100}" name="element" data-index="${i}" />
                            </div>
                    `;

                    for (let j = 0; j < point.properties.length; j++) {
                        const prop = point.properties[j];
                        const value = [prop.string[0]];

                        prop.values.forEach((v, index) => {
                            value.push(v);
                            value.push(prop.string[index + 1]);
                        });

                        html += `
                            <div class="dbg-value" style="margin-top: 5px;">
                                <label class="dbg-value__label" style="flex: 1 1 auto; padding-left: 10px;">${prop.property}</label>
                                <input class="dbg-value__input" type="text" value="${value.join('')}" name="prop" data-index="${i}" data-prop="${j}" />
                            </div>
                        `;
                    }

                    html += `
                        <div class="dbg-value" style="margin-top: 5px;">
                            <label class="dbg-value__label" style="flex: 1 1 auto; padding-left: 10px;">easing:</label>
                            <select class="dbg-value__input" name="easing" data-index="${i}" data-prop="easing">
                                <option value="">none</option>
                                ${Object.keys(easings)
                                    .map((name) => `<option value="${name}" ${point.easingName === name ? 'selected="selected"' : ''}>${name}</option>`)
                                    .join('')}
                                <option value="custom" disabled>custom</option>
                            </select>
                        </div>
                    `;

                    html += `
                        </div>
                    `;

                    debugGroup.$props.html(html);
                    debugGroup.$propsProgress = debugGroup.$props.find('.js-debug-props-progress');
                    debugGroup.$propsPoints = debugGroup.$props.find('.js-debug-props-point');
                }
            });
        }

        /**
         * Update parallax property values
         *
         * @param {object} group Group
         * @param {Event} event Event
         * @protected
         */
        updatePropsValues(group, event) {
            const input = event.target;
            const name = input.name;
            const index = parseInt(input.dataset.index, 10);
            const point = group.points[index];

            if (name === 'viewport' || name === 'element') {
                point[name] = parseFloat(input.value) / 100;

                group.update();
                group.parent.updateScrollForced();
            } else if (name === 'easing') {
                point.easingName = input.value ? input.value : null;
                point.easing = input.value ? easings[input.value] : null;

                // Reset group cache
                group.positionCache = -100;
                group.positionEasedCache = -100;
                group.interpolationCache = null;

                // Update
                this.parent.update();
            } else if (name === 'prop') {
                const prop = parseInt(input.dataset.prop, 10);
                const propName = point.properties[prop].property;
                point.properties[prop] = processProperty(propName, input.value);

                // Reset group cache
                group.positionCache = -100;
                group.positionEasedCache = -100;
                group.interpolationCache = null;

                // Update
                this.parent.updateConstraints();
                this.parent.update();
            }
        }

        /**
         * Clean up
         *
         * @protected
         */
        destroy() {
            if (this.$debug) {
                this.$debug.remove();
                this.$debug = null;
                this.$scrollParent.off(`.${this.namespace}`);
                this.$scrollParent.offpassive(`.${this.namespace}`);

                uiEventQueue.remove(uiEventQueue.QUEUE_MEASURE, this.update);
                uiEventQueue.remove(uiEventQueue.QUEUE_APPLY, this.update);
            }
        }

        /**
         * Highlight tag
         *
         * @protected
         */
        highlight($element) {
            $element.css({
                outline: 'red',
                'outline-width': '5px',
                'outline-offset': '-5px',
                'outline-style': 'dashed',
                'mix-blend-mode': 'luminosity',
            });
        }

        /**
         * Unhighlight tag
         *
         * @protected
         */
        unhighlight($element) {
            $element.css({
                outline: '',
                'outline-width': '',
                'outline-offset': '',
                'outline-style': '',
                'mix-blend-mode': '',
            });
        }

        /**
         * Scroll to element
         *
         * @protected
         */
        scrollTo($element) {
            const scroll = $element.pageOffset();
            $element.scrollParent().scrollTo(scroll.scrollTop);

            // eslint-disable-next-line
            console.log('Parallax element:', $element.get(0));
        }

        /**
         * Scroll to point
         *
         * @protected
         */
        scrollToPoint(event) {
            const $element = $(event.target);
            const groupIndex = $element.data('groupIndex');
            const pointIndex = $element.data('pointIndex');

            const group = this.getDebugGroups()[groupIndex];
            const point = group ? group.points[pointIndex] : null;

            if (point) {
                this.parent.$container.scrollParent().scrollTo(point.scroll);
            }
        }

        /**
         * Toggle accordion
         */
        toggleAccordion() {
            this.isCollapsed = !this.isCollapsed;
            this.updateAccordionUI();
            this.saveState();
        }
        updateAccordionUI() {
            const isCollapsed = this.isCollapsed;

            this.$accordionHeading.find('svg').get(0).style.transform = `rotate(${isCollapsed ? '180deg' : '0deg'})`;
            this.$accordionContent.toggleClass('is-hidden', isCollapsed);
        }

        /**
         * Returns unique ID for element
         *
         * @returns {string} Unique ID
         * @protected
         */
        getUID() {
            const $container = this.parent.$container;
            const id = $container.attr('id');

            if (id) {
                return '#' + id;
            } else {
                // Get XPath
                const path = [];
                let el = $container.get(0);

                while (el.localName !== 'body') {
                    const tagName = el.localName;
                    let sibling = el.previousElementSibling;
                    let index = 0;

                    while (sibling) {
                        if (sibling.localName === tagName) {
                            index++;
                        }
                        sibling = sibling.previousElementSibling;
                    }

                    path.reverse().push(tagName + '[' + index + ']');
                    el = el.parentElement;
                }

                return path.join('/');
            }
        }

        /**
         * Save collapsed state into localStorage
         *
         * @protected
         */
        saveState() {
            localStorage.setItem(this.getUID(), this.isCollapsed ? '1' : '0');
        }

        /**
         * Load state from local storage
         *
         * @protected
         */
        loadState() {
            const state = localStorage.getItem(this.getUID());
            this.isCollapsed = state === '1';
        }
    };
} else {
    Parallax.Debug = function () {};
}
