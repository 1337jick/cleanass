import debounce from 'lodash/debounce';
import { createGroup, closeGroup } from 'util/dev-tools/util/group';

import { ENABLED, SVG_ENABLED, SVG_MIN_WIDTH, SVG_MIN_HEIGHT, SVG_IGNORE_SELECTOR } from 'config/dev-tools';

/**
 * Check if SVG elements have `backface-visibility: hidden` or `will-change: transform` which
 * improves perofrmance in Chrome
 *
 * Issue is with SVG elements which are inside the smooth scroll section because it uses
 * transform
 *
 * This code runs only in development mode and is removed from production build
 */
if (ENABLED && SVG_ENABLED) {
    (function () {
        let isInitialRun = true;

        // Using mutation observer to detect when elemnets are added or removed
        const mutationOvserver = new MutationObserver(debounce(checkElements, 160));
        mutationOvserver.observe(document.body, { attributes: false, childList: true, subtree: true });

        function isMatrixRotationZ(matrix) {
            const matrixParts = matrix.match(/matrix\(([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,/);

            if (parseFloat(matrixParts[2]) && parseFloat(matrixParts[3])) {
                return true;
            } else {
                return false;
            }
        }

        /**
         * Check element and all parents if there are styles which cause new composition layer
         * @param {HTMLElement} el Element
         * @returns {boolean} True if there is, otherwise false
         */
        function checkStyles(el) {
            while (el && el.localName !== 'body') {
                const styles = window.getComputedStyle(el, null);

                if (styles.backfaceVisibility === 'hidden') {
                    return true;
                } else if (styles.willChange.split(' ').includes('transform')) {
                    return true;
                } else if (styles.transform && (styles.transform.indexOf('translateZ') !== -1 || styles.transform.indexOf('rotate') !== -1 || styles.transform.indexOf('matrix3d') !== -1)) {
                    return true;
                } else if (styles.transform && styles.transform.indexOf('matrix') !== -1 && isMatrixRotationZ(styles.transform)) {
                    // For firefox, which returns a matrix instead of separate components
                    return true;
                }

                el = el.parentNode;
            }

            return false;
        }
        function checkElement(el) {
            // Skip images we already checked
            if (el._svg_checked) return;

            // To get SVG actual size we need to use getBoundingClientRect instead
            // of offsetWidth / offsetHeight
            const size = el.getBoundingClientRect();

            if (size.width && size.height) {
                // Images which have width and height should be checked.
                el._svg_checked = true;
            } else {
                return;
            }

            if (size.width < SVG_MIN_WIDTH || size.height < SVG_MIN_HEIGHT) {
                // It's small enough not to cause issues
                return;
            }

            if (!checkStyles(el)) {
                const tagName = el.localName;

                if (isInitialRun) {
                    createGroup('svg', 'SVG performance - Warnings');
                }

                if (tagName === 'img') {
                    const fileName = el.currentSrc;
                    console.warn('Image element contains SVG image, which causes performance problem in Chrome for larger images. Add "svg-fix" class name to the IMG element\n', `  ${fileName}\n`, el);
                } else {
                    console.warn('SVG element causes performance problem in Chrome for larger elements. Add "svg-fix" class name to the SVG element\n', el);
                }
            }
        }

        function checkElements() {
            const svg = document.querySelectorAll('[data-scroll-section] svg');
            svg.forEach((svg) => {
                // Ignore SVG icons
                if (svg.children.length !== 1 || svg.children[0].localName !== 'use') {
                    if (!svg.matches(SVG_IGNORE_SELECTOR)) {
                        checkElement(svg);
                    }
                }
            });

            const images = document.querySelectorAll('[data-scroll-section] img');
            images.forEach((img) => {
                if (img.currentSrc && img.currentSrc.indexOf('.svg') !== -1) {
                    if (!img.matches(SVG_IGNORE_SELECTOR)) {
                        checkElement(img);
                    }
                }
            });
        }

        checkElements();

        isInitialRun = false;
        closeGroup('svg');
    })();
}
