import $ from 'common/jquery';
import { createGroup, closeGroup } from 'util/dev-tools/util/group';
import { ENABLED, LAYOUT_SHIFT_ENABLED, LAYOUT_SHIFT_DEEP_CHECK_ENABLED, LAYOUT_SHIFT_TOLLERANCE, LAYOUT_SECTION_SELECTOR, LAYOUT_ELEMENT_SELECTOR } from 'config/dev-tools';

/**
 * Check layout shift after initializing JS plugins
 *
 * This code runs only in development mode and is removed from production build
 */
if (ENABLED && LAYOUT_SHIFT_ENABLED) {
    (function () {
        /**
         * Round value
         *
         * @param {number} value Value
         * @returns {number} Rounded value
         */
        function roundPixelValue(value) {
            return ~~(value / LAYOUT_SHIFT_TOLLERANCE) * LAYOUT_SHIFT_TOLLERANCE;
        }

        /**
         * Returns element position and size relative to another optional element
         *
         * @param {HTMLElement} element Element
         * @param {object|null} [reference=null] Optional reference element
         * @returns {object} top and height properties for element
         */
        function getElementInfo(element, reference = null) {
            if (document.contains(element)) {
                const elementBox = $(element).pageOffset();
                const referenceBox = elementBox && reference ? $(reference.element).pageOffset() : null;

                if (elementBox) {
                    if (referenceBox) {
                        return {
                            top: roundPixelValue(elementBox.top - (referenceBox.top + (reference.isParent ? 0 : referenceBox.height))),
                            height: roundPixelValue(elementBox.height),
                        };
                    } else {
                        return {
                            top: roundPixelValue(elementBox.top),
                            height: roundPixelValue(elementBox.height),
                        };
                    }
                }
            }

            return null;
        }

        /**
         * Test whether we to check element for layout shift
         *
         * @param {HTMLElement} element Element which to test
         * @param {HTMLElement} reference Reference element
         * @returns {boolean} True if layout shift should be checked, otherwise false
         */
        function shouldCheck(element, reference) {
            let el = element;

            while (el && el !== reference && el !== document.body) {
                const position = window.getComputedStyle(el, null).position;
                if (position === 'absolute' || position === 'fixed') return false;
                el = el.offsetParent;
            }

            return true;
        }

        /**
         * Returns reference element
         *
         * @param {HTMLElement} element HTML element for which to find reference element
         * @param {Array} referenceList List of reference elements
         * @param {HTMLElement} parentReference Parent reference element
         * @returns {object} Reference element and whether reference element is a parent or not
         */
        function getReferenceElement(element, referenceList, parentReference) {
            let el = element;
            let isParent = false;

            while (el) {
                if (el === parentReference) {
                    return {
                        element: parentReference,
                        isParent: true,
                    };
                } else if (el !== element) {
                    if (referenceList.includes(el)) {
                        return {
                            element: el,
                            isParent: isParent,
                        };
                    }
                }

                if (el.previousElementSibling) {
                    isParent = false;
                    el = el.previousElementSibling;
                } else if (el.parentElement) {
                    isParent = true;
                    el = el.parentElement;
                } else {
                    el = null;
                }
            }

            return null;
        }

        /**
         * Returns reference to element as child of the parent
         *
         * @param {HTMLElement} element Element
         * @returns {object} Reference object
         */
        function elementToSearch(element) {
            if (element.localName === 'img') {
                const parent = element.parentElement;
                const search = 'img';
                const children = Array.from(parent.querySelectorAll(search));
                const index = children.indexOf(element);

                return {
                    element: parent,
                    search: search,
                    index: index,
                };
            } else {
                return {
                    element: element,
                    search: null,
                    index: 0,
                };
            }
        }

        /**
         * Returns element from reference of element as a child of parent
         *
         * @param {object} obj Reference object
         * @returns {HTMLElement} Element
         */
        function searchToElement(obj) {
            if (obj.search) {
                const children = Array.from(obj.element.querySelectorAll(obj.search));
                return children[obj.index];
            } else {
                return obj.element;
            }
        }

        /**
         * Get info about section and element
         *
         * @returns {Array} Section and element info
         */
        function collectInfo() {
            const sections = Array.from(document.querySelectorAll(LAYOUT_SECTION_SELECTOR));
            let refElement = null;
            let refElementModal = null;

            return sections.map((section) => {
                // If section is in modal, then make sure reference was in same modal too
                const sectionModal = section.closest('.modal');
                if (sectionModal !== refElementModal) {
                    refElementModal = sectionModal;
                    refElement = null;
                }

                // Get position and size info, if possible then relative to previous section
                const reference = refElement ? { element: refElement, isParent: false } : null;
                const position = getElementInfo(section, reference);
                let elements = [];

                if (position) {
                    refElement = section;

                    // Save info of plugins
                    if (LAYOUT_SHIFT_DEEP_CHECK_ENABLED) {
                        const pluginElements = Array.from(section.querySelectorAll(LAYOUT_ELEMENT_SELECTOR));
                        elements = pluginElements.map((element) => {
                            if (shouldCheck(element)) {
                                const reference = getReferenceElement(element, pluginElements, section);
                                const position = getElementInfo(element, reference);

                                if (reference) {
                                    return {
                                        element: elementToSearch(element),
                                        reference: reference,
                                        top: position.top,
                                        height: position.height,
                                    };
                                }
                            }

                            return null;
                        });
                    }

                    return {
                        element: section,
                        reference: reference,
                        top: position.top,
                        height: position.height,
                        elements: elements,
                    };
                } else {
                    return null;
                }
            });
        }

        /**
         * Returns a description of the element as a string
         *
         * @param {HTMLElement} element Element
         * @returns {string} Element description
         */
        function getElementDescription(element) {
            if (element.id) {
                return `#${element.id}`;
            } else if (element.className) {
                const className = element.className.replace(/\s+/, '.').trim();
                return `.${className.length > 10 ? className.substring(0, 10) + '...' : className}`;
            } else {
                return element.textContent
                    .replace(/[\r\n\t\s]+/g, ' ')
                    .trim()
                    .replace(/\s+/, ' ')
                    .substr(0, 10);
            }
        }

        /**
         * Check section and element info if it still matches
         */
        function recheckInfo(sections) {
            sections.forEach((section) => {
                if (section) {
                    const position = getElementInfo(section.element, section.reference);

                    if (position) {
                        if (position.top !== section.top) {
                            createGroup('section', 'Layout Shift - Warnings', LAYOUT_SHIFT_DEEP_CHECK_ENABLED ? null : 'In "config/dev-tools.js" enable LAYOUT_SHIFT_DEEP_CHECK_ENABLED to see more detailed info');
                            console.warn(`Section position shifted by ${position.top - section.top}px\n`, section.element, 'relative to', section.reference ? section.reference.element : null);

                            // Save to prevent duplicate messages
                            section.top = position.top;
                            section.height = position.height;
                        } else if (position.height !== section.height) {
                            createGroup('section', 'Layout Shift - Warnings', LAYOUT_SHIFT_DEEP_CHECK_ENABLED ? null : 'In "config/dev-tools.js" enable LAYOUT_SHIFT_DEEP_CHECK_ENABLED to see more detailed info');
                            console.warn(`Section height changed by ${position.height - section.height}px (from ${section.height}px to ${position.height}px)`, section.element);

                            // Check inner element heights
                            if (section.elements) {
                                let elementShift = [];

                                section.elements.forEach((item) => {
                                    if (item) {
                                        const element = searchToElement(item.element);
                                        const position = getElementInfo(element, item.reference);

                                        if (position.height !== item.height) {
                                            const sizeDiff = position.height - item.height;

                                            // Remove parent elements from elementShift which has same diff, because it's caused by this element
                                            elementShift = elementShift.filter((shift) => {
                                                if (shift.sizeDiff === sizeDiff && shift.element.contains(element)) {
                                                    return false;
                                                } else {
                                                    return true;
                                                }
                                            });

                                            // Add message
                                            elementShift.push({
                                                element: element,
                                                sizeFrom: item.height,
                                                sizeTo: position.height,
                                                sizeDiff,
                                            });
                                        }
                                    }
                                });

                                // Output element messages
                                elementShift.forEach((shift) => {
                                    createGroup('elements', `Section Elements for ${getElementDescription(section.element)}`);

                                    if (shift.element.localName === 'picture' || shift.element.localName === 'img') {
                                        console.warn(`    Image height changed by ${shift.sizeDiff}px (from ${shift.sizeFrom}px to ${shift.sizeTo}px), check "width" and "height" properties used with "lazyPicture()" or "lazyImage()" macros \n    `, shift.element);
                                    } else {
                                        console.warn(`    Element height changed by ${shift.sizeDiff}px (from ${shift.sizeFrom}px to ${shift.sizeTo}px) \n    `, shift.element);
                                    }
                                });

                                closeGroup('elements');
                            }

                            // Save to prevent duplicate messages
                            section.top = position.top;
                            section.height = position.height;
                        }
                    }
                }
            });
        }

        // List of sections and their info
        const sections = collectInfo();

        // Re-check when everything is loaded
        $(() => {
            setTimeout(() => {
                recheckInfo(sections);
                closeGroup('section');

                setInterval(() => {
                    recheckInfo(sections);
                    closeGroup('section');
                }, 3000);
            }, 1000);
        });
    })();
}
