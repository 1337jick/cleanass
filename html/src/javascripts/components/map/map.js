/* global google */

import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import map from 'lodash/map';
import each from 'lodash/each';
import filter from 'lodash/filter';
import find from 'lodash/find';
import isMatch from 'lodash/isMatch';
import responsive from 'util/responsive';
import InView from 'util/jquery/inview';
import 'util/jquery/destroyed';

import MAP_STYLES from 'components/map/map-style.json';
import MARKER_ICONS from 'components/map/marker-style.js';

/**
 * Google map with markers
 */
export default class Map {
    static get Defaults() {
        return {
            // List of locations
            locations: [],

            // Location for use when there is only one location
            // to make configuring easier
            location: null,

            zoom: 12,

            mapSelector: '.js-map',
            zoomInSelector: '.js-map-zoom-in',
            zoomOutSelector: '.js-map-zoom-out',

            // Point where map main location should be on the screen
            // Values are from 0-1:
            //   0 - left / top of the screen
            //   1 - right / bottom of the screen
            // Optionally you can set different offset for each responsive breakpoint
            //   {"xs": [0.5, 0.7], "sm": [0.5, 0.4]}
            offsetCenter: [0.5, 0.5],

            // SVG overlay
            overlay: null,

            // Markers visible by default
            markersVisible: true,

            // Markers clickable by default
            markersClickable: false,

            // Allow mouse wheel scrolling
            scrollwheel: false,

            // Allow one finger panning
            onefinger: false,
        };
    }

    constructor($container, opts) {
        this.$container = $container;
        this.markers = [];
        this.icons = {}; // Cache
        this.readyTimeout = null;

        const options = (this.options = $.extend({}, this.constructor.Defaults, opts));
        let $map = (this.$map = $container.find(this.options.mapSelector));

        if (!$map.length) {
            $map = this.$map = $container;
        }

        // On mobile markers always visible since there are no animations
        if (responsive.matches('sm-down')) {
            options.markersVisible = true;
        }

        // Zoom controls
        const $zoomIn = $(options.zoomInSelector);
        const $zoomOut = $(options.zoomOutSelector);

        $zoomIn.on('click', this.zoomIn.bind(this));
        $zoomOut.on('click', this.zoomOut.bind(this));

        // Location
        if (options.locationLat) {
            options.location = {
                lat: options.locationLat,
                lng: options.locationLng,
                icon: options.locationIcon,
            };
        }
        if (options.location) {
            options.locations.push(options.location);
        }

        if (options.locations.length) {
            options.locations = map(options.locations, this.normalizeLocationInfo.bind(this));
        }

        // Clean up global events to prevent memory leaks and errors, if pages are dynamically loaded using JS
        // Requires util/jquery/destroyed.js */
        $container.on('destroyed', this.destroy.bind(this));

        // Render when becomes visible
        new InView($map, {
            enter: this.init.bind(this),
            distance: '600px 0px 600px 0px',
            destroyOnEnter: true,
        });
    }

    /**
     * Clean up global events and timers
     *
     * @protected
     */
    destroy() {
        clearTimeout(this.readyTimeout);
    }

    /**
     * Waits till google map script is loaded and ready to be used
     * and then renders the map
     *
     * @param {function} fn Callback function
     * @protected
     */
    init() {
        const check = () => {
            if (window.google) {
                this.renderMap();
            } else {
                clearTimeout(this.readyTimeout);
                this.readyTimeout = setTimeout(check, 60);
            }
        };

        check();
    }

    /*
     * Controls
     * ----------------------------------------------------
     */

    /**
     * Returns offset center from the configuration
     */
    getOffsetCenter() {
        const offsetCenter = this.options.offsetCenter;

        if (offsetCenter.xs || offsetCenter.sm || offsetCenter.md || offsetCenter.lg || offsetCenter.xl) {
            for (let breakpoint in offsetCenter) {
                if (responsive.matches(breakpoint)) {
                    return offsetCenter[breakpoint];
                }
            }
        } else {
            return offsetCenter;
        }
    }

    /**
     * Zoom in map
     * Keep map focal point at offsetCenter position of the screen
     */
    zoomIn() {
        if (this.googleMap) {
            // Save before zooming
            const offsetCenter = this.getOffsetCenter();
            const oldCenter = this.googleMap.getCenter();
            const latlng = this.getMapOffset(
                {
                    lat: oldCenter.lat(),
                    lng: oldCenter.lng(),
                },
                [1 - offsetCenter[0], 1 - offsetCenter[1]],
            );

            this.googleMap.setZoom(this.googleMap.getZoom() + 1);

            // Restore
            const newLocation = this.getMapOffset(latlng, offsetCenter);
            const newCenter = new google.maps.LatLng(newLocation);

            this.googleMap.panTo(newCenter);
        }
    }

    /**
     * Zoom out map
     * Keep map focal point at offsetCenter position of the screen
     */
    zoomOut() {
        if (this.googleMap) {
            // Save before zooming
            const offsetCenter = this.getOffsetCenter();
            const oldCenter = this.googleMap.getCenter();
            const latlng = this.getMapOffset(
                {
                    lat: oldCenter.lat(),
                    lng: oldCenter.lng(),
                },
                [1 - offsetCenter[0], 1 - offsetCenter[1]],
            );

            this.googleMap.setZoom(this.googleMap.getZoom() - 1);

            // Restore
            const newLocation = this.getMapOffset(latlng, offsetCenter);
            const newCenter = new google.maps.LatLng(newLocation);

            this.googleMap.panTo(newCenter);
        }
    }

    /*
     * Map
     * ----------------------------------------------------
     */

    /**
     * Center map
     *
     * @param {object} [location] Center position. Marker, LatLng or object with 'lat', 'lng' properties
     * @param {boolean} quick Use animation
     */
    center(location, quick = false) {
        let center;

        if (location && typeof location === 'object') {
            let position;

            if (location instanceof google.maps.Marker) {
                position = location.getPosition().toJSON();
            } else if (location.lat && location.lng) {
                position = location;
            }

            center = this.getMapOffset(position, this.getOffsetCenter());
        }

        if (!center) {
            // Map center
            center = new google.maps.LatLng(this.getMapCenter());
        }

        // Location is optional, checking both parameters
        if (quick === true || location === true) {
            this.googleMap.setCenter(center);
        } else {
            this.googleMap.panTo(center);
        }
    }

    /**
     * Returns all markers
     *
     * @returns {array} Markers
     */
    getMarkers() {
        return this.markers;
    }

    /**
     * Returns marker by info
     *
     * @param {object} info Location info
     * @returns {object|null} Marker
     */
    getMarker(info) {
        return find(this.markers, { info: info });
    }

    /**
     * Returns map center
     *
     * @returns {object} Google maps LatLng coordinates of the map center
     * @protected
     */
    getMapOffset(latlng, offsetCenter) {
        if (this.googleMap) {
            const mapSpan = this.googleMap.getBounds().toSpan(); // a latLng - # of deg map spans

            return {
                lat: latlng.lat + mapSpan.lat() * (offsetCenter[1] - 0.5),
                lng: latlng.lng + mapSpan.lng() * (offsetCenter[0] - 0.5),
            };
        } else {
            return latlng;
        }
    }

    /**
     * Returns map center position
     *
     * @returns {object} Map center position
     * @protected
     */
    getMapCenter() {
        const location = this.options.locations[0] || { lat: 0, lng: 0 };
        return this.getMapOffset(location, this.getOffsetCenter());
    }

    /**
     * Returns marker icon info by icon id
     *
     * @param {string} id Icon id
     * @returns {object} Marker info
     * @protected
     */
    getMarkerIcon(id) {
        if (!MARKER_ICONS[id]) return null;
        if (this.icons[id]) return this.icons[id];

        const globalIcon = (window.MARKER_ICONS && window.MARKER_ICONS[id]) || {};
        const icon = $.extend(MARKER_ICONS[id], globalIcon);

        const transformed = {
            id: id,
            url: icon.url,
            scale:
                icon.scale ||
                function () {
                    return 1;
                },

            initialAnchor: icon.anchor,
            initialScaledSize: icon.scaledSize,
            lastScale: 1,
        };

        // Calculate scale
        const scale = (transformed.lastScale = transformed.scale(this.googleMap.getZoom()));

        if (icon.size) {
            transformed.size = new google.maps.Size(icon.size[0] * scale, icon.size[1] * scale);
        }
        if (transformed.initialScaledSize) {
            transformed.scaledSize = new google.maps.Size(transformed.initialScaledSize[0] * scale, transformed.initialScaledSize[1] * scale);
        }
        if (transformed.initialAnchor) {
            transformed.anchor = new google.maps.Point(transformed.initialAnchor[0] * scale, transformed.initialAnchor[1] * scale);
        }

        this.icons[id] = transformed;
        return transformed;
    }

    /**
     * Change icon scale when comming in / out
     *
     * @protected
     */
    updateIconScale() {
        for (let key in this.icons) {
            const icon = this.icons[key];
            const scale = icon.scale(this.googleMap.getZoom());

            if (icon.lastScale !== scale) {
                icon.lastScale = scale;

                if (icon.initialScaledSize) {
                    icon.scaledSize = new google.maps.Size(icon.initialScaledSize[0] * scale, icon.initialScaledSize[1] * scale);
                }
                if (icon.initialAnchor) {
                    icon.anchor = new google.maps.Point(icon.initialAnchor[0] * scale, icon.initialAnchor[1] * scale);
                }

                // Update all markers
                const markers = this.getMarkersBy({ icon: key });

                for (let i = 0; i < markers.length; i++) {
                    markers[i].setIcon(icon);
                }
            }
        }
    }

    /**
     * Render map
     *
     * @protected
     */
    renderMap() {
        const $map = this.$map;

        // Create map
        this.googleMap = new google.maps.Map($map.get(0), {
            center: this.getMapCenter(),
            zoom: this.options.zoom,

            disableDefaultUI: true,
            styles: MAP_STYLES,
            // backgroundColor: '#083080',

            // Prevent one finger movement
            gestureHandling: this.options.onefinger ? 'auto' : 'cooperative',

            // Prevent mosue wheel scrolling
            scrollwheel: this.options.scrollwheel,
        });

        // Create all markers
        this.markers = filter(map(this.options.locations, this.createMarker.bind(this)));

        // Create overlay
        // new MapOverlay(this.googleMap);

        // Update icon scale
        this.googleMap.addListener('zoom_changed', this.updateIconScale.bind(this));

        // Re-center when ready
        google.maps.event.addListenerOnce(this.googleMap, 'bounds_changed', () => {
            this.center(true);
        });
    }

    /**
     * Creates marker
     *
     * @param {object} location Location data
     * @protected
     */
    createMarker(location) {
        const icon = this.getMarkerIcon(location.icon);
        if (!icon) return false;
        let visible = this.options.markersVisible;
        let clickable = this.options.markersVisible ? this.options.markersClickable : false;

        if ('visible' in location && !location.visible) {
            visible = false;
            clickable = false;
        }

        const marker = new google.maps.Marker({
            position: new google.maps.LatLng(location.lat || 0, location.lng || 0),
            label: this.getMarkerLabel(location),
            icon: icon,
            opacity: visible ? 1 : 0,
            clickable: clickable,
            map: this.googleMap,
        });

        marker.info = location;

        return marker;
    }

    /**
     * Returns marker label object
     *
     * @param {object} location Location data
     * @returns {object} Marker label object
     * @protected
     */
    getMarkerLabel(location) {
        let label = location.label || {};

        // Convert to object
        if (typeof label === 'string') {
            label = {
                text: label,
            };
        }

        // If icon has a label, then overwrite
        const icon = this.getMarkerIcon(location.icon);

        if (icon.label) {
            label = $.extend({}, icon.label, label);
        }

        // Add classname, remove other styles to allow
        // styling through CSS
        label.className = 'map__marker-label';
        label.color = '';
        label.fontSize = '';
        label.fontFamily = '';

        if (label.text) {
            return label;
        } else {
            return null;
        }
    }

    /**
     * Normalizes location information
     *
     * @param {object} location Location data
     * @returns {object} Normalized location info with 'lat', 'lng' and 'icon' properties
     * @protected
     */
    normalizeLocationInfo(location) {
        return $.extend({}, location, {
            lat: location.lat || 0,
            lng: location.lng || 0,
            icon: location.icon || 'default',
        });
    }

    /**
     * Show markers by icon id
     *
     * @param {object} predicate Object which properties must match marker info
     */
    showMarkers(predicate) {
        const markers = this.getMarkersBy(predicate);

        each(markers, (marker) => {
            marker.setOpacity(1);
            marker.setClickable(true);
        });
    }

    /**
     * Hide markers by icon id
     *
     * @param {object} predicate Object which properties must match marker info
     */
    hideMarkers(predicate) {
        const markers = this.getMarkersBy(predicate);

        each(markers, (marker) => {
            marker.setOpacity(0);
            marker.setClickable(false);
        });
    }

    /**
     * Returns list of markers by icon id
     *
     * @param {string} id Icon id
     * @returns {array} Markers
     * @protected
     */
    getMarkersByIcon(id) {
        return this.getMarkersBy({ icon: id });
    }

    /**
     * Returns list of markers which info matches predicate
     *
     * @param {object} predicate Object which properties must match marker info
     * @returns {array} Markers
     * @protected
     */
    getMarkersBy(predicate) {
        const markers = this.getMarkers();

        if (predicate) {
            return filter(markers, (marker) => {
                return isMatch(marker.info, predicate);
            });
        } else {
            return markers;
        }
    }
}

$.fn.googleMap = createPlugin(Map, {
    api: ['center', 'getMarkers', 'getMarker', 'showMarkers', 'hideMarkers', 'instance'],
});
