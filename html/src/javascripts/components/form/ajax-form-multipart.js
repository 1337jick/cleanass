import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import map from 'lodash/map';
import AjaxForm from 'components/form/ajax-form';

/**
 * Form consisting of multiple parts / sections with accordion
 */
export default class AjaxFormMultipart extends AjaxForm {
    static get Defaults() {
        return $.extend({}, AjaxForm.Defaults, {
            toggleButtonSelector: '.js-form-section-toggle',
            backButtonSelector: '.js-form-section-back',

            // Either 'accordion' or tabs'
            controller: 'accordion',
        });
    }

    constructor($container, opts) {
        super($container, opts);

        if (this.options.controller === 'accordion') {
            this.controller = new MultipartAccordionAdapter(this.$form);
        } else if (this.options.controller === 'tabs') {
            this.controller = new MultipartTabsAdapter(this.$form);
        } else {
            throw new Error(`Unsupported AjaxFormMultipart controller "${this.options.controller}"`);
        }

        this.sections = map(Array(this.controller.getSectionCount()), () => {
            return {
                isValid: false,
            };
        });

        this.$back = $container.find(this.options.backButtonSelector);

        $container.find(this.options.toggleButtonSelector).on('click', this.handleSectionToggle.bind(this));
        this.$back.on('click', this.sectionBack.bind(this));
    }

    submit() {
        if (this.isLoading) return; // prevent double submit

        if (this.sectionNext() !== false) {
            super.submit();
        }
    }

    handleSectionToggle(event) {
        const id = this.controller.getSectionIdByElement($(event.target));
        const index = this.controller.getSectionIndex(id);
        const activeIndex = this.controller.getActiveSectionIndex();
        const sections = this.sections;

        if (activeIndex > index) {
            // Changing to one of the previous sections, allow
        } else if (this.validateSection(activeIndex)) {
            if (sections[index - 1].isValid) {
                // Previous section (comparing to the one we try to open) is valid, allow opening
            } else {
                // Current section is valid, open next invalid section or the one user wants to open
                for (let i = 0; i < sections.length; i++) {
                    if (!sections[i].isValid || i === index) {
                        event.preventDefault();
                        this.controller.openSection(this.controller.getSectionId(i));
                        this.afterSectionChange(i);
                        break;
                    }
                }
            }
        } else {
            // Current section is not valid, don't allow changing sections
            event.preventDefault();
        }
    }

    /**
     * After section changes enable / disable back navigation button
     *
     * @param {number} index Index
     * @protected
     */
    afterSectionChange(index) {
        this.$back.toggleClass('is-disabled', index === 0);
    }

    sectionBack() {
        const index = this.controller.getActiveSectionIndex();

        if (index > 0) {
            this.controller.openSection(this.controller.getSectionId(index - 1));
            this.afterSectionChange(index - 1);
        }
    }

    /**
     * Validate currently opened section
     */
    validateSection(index) {
        const $inputs = this.controller.getSectionElement(this.controller.getSectionId(index)).find('input, select, textarea');

        if ($($inputs).valid()) {
            this.markSectionValid(index);
            return true;
        } else {
            this.markSectionInvalid(index);
            return false;
        }
    }

    markSectionValid(index) {
        this.sections[index].isValid = true;
    }
    markSectionInvalid(index) {
        const sections = this.sections;

        for (let i = index; i < sections.length; i++) {
            sections[i].isValid = false;
        }
    }

    sectionNext() {
        const index = this.controller.getActiveSectionIndex();

        if (this.validateSection(index)) {
            if (index < this.controller.getSectionCount() - 1) {
                // Open next section
                this.controller.openSection(this.controller.getSectionId(index + 1));
                this.afterSectionChange(index + 1);
                return false;
            } else {
                // Submit form
                return true;
            }
        } else {
            return false;
        }
    }
}

class MultipartAccordionAdapter {
    constructor($container) {
        this.$container = $container;
    }

    getSectionElement(id) {
        return this.$container.accordion('getContent', id);
    }
    getSectionIds() {
        return this.$container.accordion('getAllIds');
    }
    getSectionCount() {
        return this.getSectionIds().length;
    }
    getSectionId(index) {
        return this.getSectionIds()[index];
    }
    getSectionIdByElement($element) {
        return this.$container.accordion('getId', $element);
    }
    getSectionIndex(id) {
        const ids = this.getSectionIds();
        return ids.indexOf(id);
    }
    getActiveSectionIndex() {
        const ids = this.$container.accordion('getAllActiveIds');
        return this.getSectionIndex(ids[ids.length - 1]);
    }
    openSection(id) {
        this.$container.accordion('open', id);
    }
}

class MultipartTabsAdapter {
    constructor($container) {
        this.$container = $container;
    }

    getSectionElement(id) {
        return this.$container.tabs('getContent', id);
    }
    getSectionIds() {
        return this.$container.tabs('getAllIds');
    }
    getSectionCount() {
        return this.$container.tabs('getCount');
    }
    getSectionId(index) {
        return this.$container.tabs('getId', index);
    }
    getSectionIdByElement($element) {
        return this.$container.tabs('getId', $element);
    }
    getSectionIndex(id) {
        return this.$container.tabs('getIndex', id);
    }
    getActiveSectionIndex() {
        return this.$container.tabs('getIndex');
    }
    openSection(id) {
        this.$container.tabs('open', id);
    }
}

$.fn.ajaxFormMultipart = createPlugin(AjaxFormMultipart, {
    // 'api': ['reset', 'enable', 'disable', 'addCustomResponseHandler', 'addCustomValidator'] // API methods
});
