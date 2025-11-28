export default class PluginBase {
    constructor(parent) {
        this.$container = parent.$container;
        this.ns = parent.ns;
        this.parent = parent;
    }

    get options() {
        return this.parent.options;
    }
    get items() {
        return this.parent.callPlugins('getItems');
    }
    get itemsStack() {
        return this.parent.callPlugins('getItemsStack');
    }

    // init () {
    // }

    // enable () {
    // }

    // disable () {
    // }
}
