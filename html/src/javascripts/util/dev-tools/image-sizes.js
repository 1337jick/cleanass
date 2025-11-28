import debounce from 'lodash/debounce';
import { ENABLED, IMAGE_SIZES_ENABLED, IMAGE_SIZES_OVERLAY_ENABLED } from 'config/dev-tools';

/**
 * Check if image source image width and height is larger than rendered image width and height
 * If it's not then image quality will be insufficient
 *
 * This code runs only in development mode and is removed from production build
 */
if (ENABLED && IMAGE_SIZES_ENABLED) {
    (function () {
        // List of images which to ignore
        const IGNORE_IMAGES = ['data:image/', 'px.gif', 'px-2x1.gif', '.svg'];

        // Skip overlay on the example pages
        const SKIP_OVERLAY = document.location.pathname.startsWith('/examples/');

        // List of all images
        const images = [];

        // Lsit of images which we need to check
        let imageWhichToCheck = [];

        // Using mutation observer to detect when image elemnets are added or removed
        const mutationOvserver = new MutationObserver(debounce(checkImageElements, 160));
        mutationOvserver.observe(document.body, { attributes: false, childList: true, subtree: true });

        // Using resize observer to detect when image size change
        const resizeObserver = new ResizeObserver(checkImageSizes);

        /**
         * Add image to the list of images which we need to check
         * @param {HTMLImageElement} el Image
         */
        function addImage(el) {
            images.push(el);
            resizeObserver.observe(el);
            el.addEventListener('load', handleImageLoad, false);
            addImageToCheck(el);
        }

        /**
         * Remove image from the list of images which we need to check
         * @param {HTMLImageElement} el Image
         */
        function removeImage(el) {
            const index = images.indexOf(el);
            images.splice(index, 1);
            resizeObserver.unobserve(el);

            const indexCheck = imageWhichToCheck.indexOf(el);
            if (indexCheck !== -1) {
                imageWhichToCheck.splice(indexCheck, 1);
            }

            el.removeEventListener('load', handleImageLoad, false);
        }

        function addImageToCheck(el) {
            if (images.indexOf(el) !== -1 && imageWhichToCheck.indexOf(el) === -1) {
                imageWhichToCheck.push(el);
                checkImageSizesDelayed();
            }
        }

        /**
         * Find images which has been added or removed from the HTML
         * and add or remove them from the list of images which we need to check
         */
        function checkImageElements() {
            images.forEach((el) => {
                if (!el.closest('body')) {
                    removeImage(el);
                }
            });
            document.querySelectorAll('img').forEach((el) => {
                const src = el.currentSrc;
                if (src && images.indexOf(el) === -1) {
                    addImage(el);
                }
            });
        }

        /**
         * On image load re-check image
         * @param {Event} event Event
         */
        function handleImageLoad(event) {
            addImageToCheck(event.target);
        }

        /**
         * Returns image placeholder width/height/ratio
         * @param {HTMLImageElement} el Image
         * @returns {object} Placegolder 'width', 'height' and 'ratio' if it exists, otherwise null
         */
        function getPlaceholderSize(el) {
            const src = el.currentSrc;
            const sourceList = Array.from(el.parentElement.querySelectorAll('source')).concat(el);

            for (let i = 0; i < sourceList.length; i++) {
                const source = sourceList[i];
                const srcSource = source.getAttribute('srcset') || source.getAttribute('src');

                if (srcSource === src || document.location.origin + srcSource === src) {
                    if (source.dataset.placeholderWidth && source.dataset.placeholderHeight) {
                        const width = parseFloat(source.dataset.placeholderWidth);
                        const height = parseFloat(source.dataset.placeholderHeight);

                        return {
                            ratio: width / height,
                            width,
                            height,
                            el: source,
                        };
                    } else {
                        return null;
                    }
                }
            }

            return null;
        }

        /**
         * Check image size and output to console any issues
         * @param {HTMLImageElement} el Image
         */
        function checkImageSize(el) {
            const src = el.currentSrc;
            const width = el.offsetWidth;
            const height = el.offsetHeight;

            if (src && width && height) {
                for (let i = 0; i < IGNORE_IMAGES.length; i++) {
                    if (src.indexOf(IGNORE_IMAGES[i]) !== -1) {
                        return;
                    }
                }

                if (el.naturalWidth && el.naturalHeight) {
                    const objectFit = window.getComputedStyle(el, null).objectFit;
                    let validSize = false;

                    if (objectFit === 'contain') {
                        validSize = el.naturalWidth >= width || el.naturalHeight >= height;
                    } else {
                        validSize = el.naturalWidth >= width && el.naturalHeight >= height;
                    }

                    // Show warning above the image
                    if (!SKIP_OVERLAY) {
                        const ratio = objectFit === 'contain' ? Math.max(el.naturalWidth / width, el.naturalHeight / height) : Math.min(el.naturalWidth / width, el.naturalHeight / height);
                        const ratioTooLarge = window.innerWidth < 720 ? ratio > 3 : ratio > 2;
                        const ratioTooSmall = ratio < 1;

                        if (IMAGE_SIZES_OVERLAY_ENABLED || ratioTooLarge || ratioTooSmall) {
                            setOverlayMessage(el.parentElement, { large: ratioTooLarge, small: ratioTooSmall }, el.naturalWidth, el.naturalHeight, 0, width, height, ratio);
                            el._ratioWarning = true;
                        } else if (!ratioTooLarge && !ratioTooSmall && el._ratioWarning) {
                            setOverlayMessage(el.parentElement, { large: false, small: false });
                            el._ratioWarning = false;
                        }
                    }

                    // Check if placeholder ratio matches image ratio
                    if (el._checkIgnorePlaceholderRatio !== el.currentSrc) {
                        el._checkIgnorePlaceholderRatio = el.currentSrc;

                        const placeholderSize = getPlaceholderSize(el);
                        let validPlaceholder = true;

                        if (placeholderSize) {
                            const currentRatio = el.naturalWidth / el.naturalHeight;

                            // Size difference between current image and placeholder image based on current image size
                            const currentCalculatedSize = el.naturalWidth > el.naturalHeight ? width / currentRatio : height * currentRatio;
                            const placeholderCalculatedSize = el.naturalWidth > el.naturalHeight ? width / placeholderSize.ratio : height * placeholderSize.ratio;
                            const diff = Math.abs(currentCalculatedSize - placeholderCalculatedSize);

                            if (diff > 3) {
                                // Report error in console only once for given image URL
                                if (!el._checkIgnorePlaceholderRatioError || !(el.currentSrc in el._checkIgnorePlaceholderRatioError)) {
                                    el._checkIgnorePlaceholderRatioError = el._checkIgnorePlaceholderRatioError || {};
                                    el._checkIgnorePlaceholderRatioError[el.currentSrc] = true;

                                    console.error(
                                        `Image ratio doesn't match placeholder ratio. Check "width" and "height" attributes used for ${el.parentElement.tagName === 'PICTURE' ? 'lazyPicture()' : 'lazyImage()'} \n`,
                                        `  Image ratio is ${currentRatio.toFixed(2)} (${el.naturalWidth} x ${el.naturalHeight})\n`,
                                        `  Placeholder ratio is ${placeholderSize.ratio.toFixed(2)} (${placeholderSize.width} x ${placeholderSize.height})\n`,
                                        '  Source:\n',
                                        el,
                                        placeholderSize.el,
                                    );
                                }

                                // Show message in overlay
                                if (!SKIP_OVERLAY && !el._ratioWarning) {
                                    validPlaceholder = false;
                                    setOverlayMessage(el.parentElement, { placeholder: true }, el.naturalWidth, el.naturalHeight, currentRatio, placeholderSize.width, placeholderSize.height, placeholderSize.ratio);
                                }
                            }
                        }

                        // Reset / hide message
                        if (!SKIP_OVERLAY && validPlaceholder) {
                            setOverlayMessage(el.parentElement, { placeholder: false });
                        }
                    }

                    // Report only once
                    if (!validSize && (!el._checkIgnoreSize || !(el.currentSrc in el._checkIgnoreSize))) {
                        el._checkIgnoreSize = el._checkIgnoreSize || {};
                        el._checkIgnoreSize[el.currentSrc] = true;

                        let fileName = src.replace(document.location.origin, '').replace(/(\.(webp|jpg|jpeg|gif|png|avif))\?.*/, '$1');
                        console.warn(`Image size to small: image element is ${width}x${height}; image source size is ${el.naturalWidth}x${el.naturalHeight}\n`, `  ${fileName}\n`, el);
                    }
                }
            }
        }

        /**
         * Check image sizes
         * @param {array} entries Array of entries
         */
        function checkImageSizes(entries) {
            for (const entry of entries) {
                addImageToCheck(entry.target);
                checkImageSize(entry.target);
            }
        }

        /**
         * Set / remove attribute from element
         *
         * @param {HTMLElement} element Element
         * @param {string|number} name Attribute name
         * @param {string|number} value Attribute value
         * @param {boolean} isSet If true attribute will be set, otherwise removed
         */
        function toggleAttribute(element, name, value, isSet) {
            if (isSet) {
                element.setAttribute(name, value);
            } else {
                element.removeAttribute(name, value);
            }
        }

        /**
         * Set overlay message on an element
         *
         * @param {HTMLElement} element Element
         * @param {object|null} [types=null] Types, either null or an object { placeholder: false, large: false, small: false }
         * @param {number} [naturalWidth=0] Natural image width
         * @param {number} [naturalHeight=0] Natural image height
         * @param {number} [naturalRatio=0] Natural image ratio, only for placeholder type
         * @param {number} [elementWidth=0] Image element width
         * @param {number} [elementHeight=0] Image element height
         * @param {number} [elementRatio=0] Image element ratio
         * @see html/src/stylesheets/base/_dev-tools.scss
         */
        function setOverlayMessage (element, types = null, naturalWidth = 0, naturalHeight = 0, naturalRatio = 0, elementWidth = 0, elementHeight = 0, elementRatio = 0) {
            if (types && 'large' in types) element.classList.toggle('dev-tools-ratio-too-large', types.large);
            if (types && 'small' in types) element.classList.toggle('dev-tools-ratio-too-small', types.small);
            if (types && 'placeholder' in types) element.classList.toggle('dev-tools-ratio-placeholder', types.placeholder);

            // Placeholder message
            if (types && 'placeholder' in types) {
                toggleAttribute(element, 'data-placeholder-natural-width', naturalWidth, types.placeholder);
                toggleAttribute(element, 'data-placeholder-natural-height', naturalHeight, types.placeholder);
                toggleAttribute(element, 'data-placeholder-natural-ratio', naturalRatio.toFixed(2), types.placeholder);
                toggleAttribute(element, 'data-placeholder-width', elementWidth, types.placeholder);
                toggleAttribute(element, 'data-placeholder-height', elementHeight, types.placeholder);
                toggleAttribute(element, 'data-placeholder-ratio', elementRatio.toFixed(2), types.placeholder);
            }

            // Image size message
            if (types && ('large' in types || 'small' in types)) {
                toggleAttribute(element, 'data-natural-width', naturalWidth, types.small || types.large);
                toggleAttribute(element, 'data-natural-height', naturalHeight, types.small || types.large);
                toggleAttribute(element, 'data-width', elementWidth, types.small || types.large);
                toggleAttribute(element, 'data-height', elementHeight, types.small || types.large);
                toggleAttribute(element, 'data-ratio', elementRatio.toFixed(2), types.small || types.large);
            }
        }

        /**
         * Check image sizes, debounced to prevent too many calls
         */
        const checkImageSizesDelayed = debounce(function () {
            const check = imageWhichToCheck;
            imageWhichToCheck = [];
            check.forEach(checkImageSize);
        }, 1000);

        // Add all images immediatelly
        checkImageElements();
    })();
}
