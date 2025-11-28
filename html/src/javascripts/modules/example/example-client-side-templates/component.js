import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import 'util/jquery/serializeobject';
import 'util/template/jquery.template';

/**
 * Sample component
 */
class ExampleTemplateComponent {
    static get Defaults() {
        return {
            templateSelector: 'script[type="text/template"]',
        };
    }

    constructor($container, opts) {
        const options = (this.options = $.extend({}, this.constructor.Defaults, opts));
        this.$container = $container;

        // Find all templates, initialize options
        this.$templates = $container.find(options.templateSelector);
        this.$templates.template({
            removeSiblings: true, // Remove existing siblings since we have server-side rendered content
        });

        // On any input change re-render template
        $container.on('input change', this.updateTemplate.bind(this));
    }

    updateTemplate() {
        // Get all input values
        const values = this.$container.serializeObject();
        // Re-render replacing existing content
        this.$templates.template('replace', values);
    }
}

$.fn.exampleTemplateComponent = createPlugin(ExampleTemplateComponent);
