import $ from 'common/jquery';
import 'util/template/jquery.template';
import createPlugin from 'jquery-plugin-generator';
import minimatch from 'minimatch';
import each from 'lodash/each';

const PATH_PREFIX = '/assets/images';
const BREAKPOINT_SORT = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl', 'xxxl', 'xxxxl'];

/**
 * Sample component
 */
class GeneratedImageList {

    static get Defaults () {
        return {
            config: null,
        };
    }

    constructor ($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.$container = $container;
        this.data = {};
        this.$list = $container.find('.js-list');
        this.$info = $container.find('.js-info');
        this.$preview = $container.find('.js-preview');
        this.state = this.loadState();
        this.selectedInfo = null;

        this.load();
        this.$list.on('click returnkey', 'a[data-id]', this.handleItemClick.bind(this));
        this.$list.on('click returnkey', 'a[data-toggle]', this.handleFolderClick.bind(this));
    }

    /**
     * Load image data from cache
     */
    load () {
        fetch(`${ PATH_PREFIX }/cache.json`)
            .then(response => response.json())
            .then(this.process.bind(this))
            .then(this.renderList.bind(this))
            .then(() => {
                // Open previously selected item
                const id = localStorage.getItem('generatedImageListSelected');
                if (id && this.data[id]) {
                    this.select(id);
                }
            });
    }

    /**
     * Normalize path between Windows and other OS
     *
     * @param {string} path File order folder path
     * @returns {string} Path
     */
    normalizePath (path) {
        if (typeof path === 'string') {
            return path.replace(/\\/g, '/');
        } else {
            return path;
        }
    }

    /**
     * Process loaded data
     *
     * @param {object} data Data
     */
    process (data) {
        const grouped = {};

        for (let i = 0; i < data.length; i++) {
            const item = data[i];
            item.sourceFileName = this.normalizePath(item.sourceFileName);
            item.targetFileName = this.normalizePath(item.targetFileName);

            const id = item.sourceFileName;
            const sourceFileNameWithoutExtension = item.sourceFileName.replace(/\.(png|jpg|jpeg|webp|avif)/, '');

            if (!(id in grouped)) {
                grouped[id] = {
                    src: id,
                    responsive: {},
                    standalone: [],
                };
            }

            const breakpoint = this.getBreakpointName(item.targetFileName);

            if (breakpoint) {
                const extension = this.getTargetExtension(item);
                const size = this.getTargetSize(item);

                // Find variant, eg. if if size is "-small@md", then variant is "-small". For "@md" variant is empty ""
                const sizeVariant = this.getFileNameWithoutBreakpoint(item.targetFileName).replace(sourceFileNameWithoutExtension, '');

                grouped[id].responsive[sizeVariant] = grouped[id].responsive[sizeVariant] || {};
                grouped[id].responsive[sizeVariant][breakpoint] = {
                    src: PATH_PREFIX + item.targetFileName + extension,
                    ...size
                };
            } else {
                const extension = this.getTargetExtension(item);
                const size = this.getTargetSize(item);

                grouped[id].standalone.push({
                    src: PATH_PREFIX + item.targetFileName + extension,
                    ...size
                });
            }
        }

        // Find sources which have breakpoints in their name and add new "responsive" variant
        // This is usually used if mobile image.
        const sourcesWithBreakpoint = {};

        for (let i = 0; i < data.length; i++) {
            const item = data[i];
            const sourceFileName = this.getFileNameWithoutExtension(item.sourceFileName);
            const breakpoint = this.getBreakpointName(sourceFileName, true);

            if (breakpoint && item.sourceSize) {
                // ID is original filename, we try to find a file which doesn't have breakpoint in their name
                const sourceExtension = this.getExtension(item.sourceFileName);
                const targetExtension = this.getTargetExtension(item);
                const id = this.getFileNameWithoutBreakpoint(sourceFileName) + sourceExtension;
                const size = this.getTargetSize(item);

                sourcesWithBreakpoint[id] = sourcesWithBreakpoint[id] || {};

                // Comment
                const comment = sourcesWithBreakpoint[id].comment;
                sourcesWithBreakpoint[id].comment = (comment ? comment + '<br />' : '') + `Using <b>${ sourceFileName }</b> for <b>${ breakpoint }</b> breakpoint.`;

                sourcesWithBreakpoint[id][breakpoint] = {
                    src: PATH_PREFIX + item.targetFileName + targetExtension,
                    ...size
                };
            }
        }

        for (let id in sourcesWithBreakpoint) {
            const source = sourcesWithBreakpoint[id];

            if (grouped[id] && grouped[id].responsive['']) {
                const original = grouped[id].responsive[''];
                let valid = true;

                // Make sure there already isn't such breakpoint in original
                for (let breakpoint in source) {
                    if (breakpoint in original) {
                        valid = false;
                        break;
                    }
                }

                // Copy original object (we want to keep existing one too) and
                // add points
                if (valid) {
                    grouped[id].responsive['adjusted with source'] = Object.assign({}, original, source);
                }
            }
        }

        for (let key in grouped) {
            grouped[key].responsive = Object.values(grouped[key].responsive);
        }

        return grouped;
    }

    /**
     * Returns breakpoint name from filename by checking "@..."
     *
     * @param {string} fileName Filename
     * @param {boolean} extended Extended search, check for "-mobile" and "-xs" too
     * @returns {string|null} Breakpoint name
     */
    getBreakpointName (fileName, extended = false) {
        const match = fileName.match(/@([a-z]+)/);

        if (match) {
            return match[1];
        } else if (extended) {
            const match = fileName.match(/(-xs|-mobile)(\..*)?$/);
            if (match) {
                return 'xs';
            }
        }

        return null;
    }

    /**
     * Returns file name without extension
     *
     * @param {string} fileName Filename
     * @returns {string} File name without extension
     */
    getFileNameWithoutExtension (fileName) {
        return fileName.replace(/\.(jpg|webp|png|gif|avif)$/, '');
    }

    /**
     * Returns file name without breakpoint
     *
     * @param {string} fileName Filename
     * @returns {string} File name without @xs, -xs or -mobile in it
     */
    getFileNameWithoutBreakpoint (fileName) {
        return fileName.replace(/(@.*|-xs|-mobile)$/, '');
    }

    /**
     * Returns file extension
     *
     * @param {string} fileName Filename
     * @returns {string} Extension
     */
    getExtension (fileName) {
        const match = fileName.match(/\.[a-z]+$/);
        return match ? match[0] : '';
    }

    /**
     * Returns file extension for target
     *
     * @param {object} item Item
     * @returns {string} File extension
     */
    getTargetExtension (item) {
        if (item.copy) {
            // Target filename already contains extension
            return '';
        }

        if (item.encode) {
            if (item.encode.webp) return '.webp';
            if (item.encode.png) return '.png';
            if (item.encode.jpg) return '.jpg';
            if (item.encode.avif) return '.avif';
        }

        const extension = item.sourceFileName.match(/\..*?$/);
        return extension ? extension[0] : '';
    }

    /**
     * Returns target image width and height
     *
     * @param {object} item Item
     * @returns {object} Width and height
     */
    getTargetSize (item) {
        if (item.resize) {
            if (item.resize.width && item.resize.height) {
                return item.resize;
            } else if (item.sourceSize) {
                const ratio = item.sourceSize.width / item.sourceSize.height;
                return {
                    width: Math.ceil(item.resize.width ? item.resize.width : item.resize.height * ratio),
                    height: Math.ceil(item.resize.height ? item.resize.height : item.resize.width / ratio),
                };
            }
        } else if (item.sourceSize) {
            return item.sourceSize;
        }
        return {};
    }

    /**
     * Render image list
     *
     * @param {object} data
     */
    renderList (data) {
        this.data = data;

        // Get folder path
        Object.values(data).forEach((item) => {
            item.folder = item.src.replace(/\/[^\\/]+$/, '').replace(/^\//, '').split('/');
        });

        // Sort by responsive / non-responsive
        const list = Object.values(data).sort((a, b) => {
            return a.src.localeCompare(b.src);
        });

        // Folder and file list
        const html = this.renderFolderTree(this.groupByFolder(list));
        this.$list.html(html);

        this.$container.trigger('resize');
    }

    /**
     * Group list by folders
     * Used for rendering the list
     *
     * @param {array} items Items
     * @param {number} index Index
     * @returns {object}
     */
    groupByFolder (items, index = 0) {
        const folders = [];
        const foldersMapped = {};
        const files = [];

        for (let i = 0; i < items.length; i++) {
            const folder = items[i].folder[index];
            if (!folder) {
                files.push(items[i]);
            } else if (!(folder in foldersMapped)) {
                foldersMapped[folder] = true;

                const matchingFolders = items.filter((item) => item.folder[index] === folder);
                const grouped = this.groupByFolder(matchingFolders, index + 1);

                folders.push({
                    id: items[i].folder.slice(0, index + 1).join('_'),
                    name: folder,
                    folders: grouped.folders,
                    files: grouped.files,
                });
            }
        }

        folders.sort((a, b) => {
            const aPrefix = a.name.match(/^[0-9]+/);
            const bPrefix = b.name.match(/^[0-9]+/);

            if (aPrefix && bPrefix) {
                return parseInt(aPrefix[0], 10) - parseInt(bPrefix[0], 10);
            } else {
                return a.name.localeCompare(b.name);
            }
        });

        return {
            folders,
            files
        };
    }

    renderFolderTree (list) {
        let html = '';

        list.folders.forEach((item) => {
            html += `<li>
                <a data-toggle="${ item.id }" class="image-list__folder"><span>${ item.name }</span></a>
                <ol class="image-list__list ${ this.getState(item.id) ? '' : 'is-hidden' }">${ this.renderFolderTree(item) }</ol>
            </li>`;
        });
        list.files.forEach((item) => {
            const name = item.src.replace(/^.*\//, '');

            html += `<li>
                <a data-id="${ item.src }" class="image-list__link">${ name }</a>
            </li>`;
        });

        return html;
    }

    /**
     * When item is clicked show item info
     */
    handleItemClick (event) {
        const $link = $(event.currentTarget);
        const id = $link.data('id');

        this.select(id);
    }

    /**
     * When clicking on folder title expand /collapse it
     */
    handleFolderClick (event) {
        const $link = $(event.currentTarget);
        const id = $link.data('toggle');
        const $folder = $link.next();

        $folder.toggleClass('is-hidden');
        this.$container.trigger('resize');
        this.setState(id, !$folder.hasClass('is-hidden'));
    }

    select (id) {
        let $link = $();

        try {
            $link = this.$list.find(`a[data-id="${ id }"]`);
        } catch (err) {
            // ...
        }

        const info = this.data[id];

        this.$list.find('.is-active').removeClass('is-active');
        $link.addClass('is-active');

        this.generateImages(info).then((images) => {
            const pictures = this.generatePicture(info);
            this.selectedInfo = {
                responsive: pictures,
                standalone: images,
            };

            this.$info.template('replace', {
                info,
                pictures: pictures,
                images: images,
                rules: this.getBuildRules(info.src),
                liip: this.getLIIPRules(info.src, info.standalone),
            });
            this.$preview.template('replace', {
                info,
                pictures: pictures,
                images: images,
            });
        });

        this.$container.trigger('resize');
        localStorage.setItem('generatedImageListSelected', id);
    }

    /**
     * Sort object by breakpoint/pattern name where name can be '@xs', '-something@xs', '-md', etc.
     *
     * @param {object} patterns Patterns
     * @returns {object} Sorted object
     */
    sortByName (patterns) {
        let keys = Object.keys(patterns);
        let groups = {};
        let sortedKeys = [];

        const getKeyParts = (key) => {
            let breakpointPart = null;

            BREAKPOINT_SORT.forEach((breakpoint) => {
                if (key.endsWith(`@${ breakpoint }`)) {
                    breakpointPart = `@${ breakpoint }`;
                } else if (key.endsWith(`-${ breakpoint }`)) {
                    breakpointPart = `-${ breakpoint }`;
                }
            });

            if (breakpointPart) {
                return {
                    prefix: key.slice(0, key.indexOf(breakpointPart)),
                    breakpoint: breakpointPart.replace('@', '').replace('-', ''),
                    key,
                };
            } else {
                return {
                    prefix: key,
                    breakpoint: '',
                    key,
                };
            }
        };

        keys.forEach((key) => {
            const parts = getKeyParts(key);
            groups[parts.prefix] = groups[parts.prefix] || [];
            groups[parts.prefix].push(parts);
        });

        each(groups, (group) => {
            group = group.sort((a, b) => {
                return BREAKPOINT_SORT.indexOf(a.breakpoint) - BREAKPOINT_SORT.indexOf(b.breakpoint);
            });

            sortedKeys = sortedKeys.concat(group.map((item) => item.key));
        });

        return sortedKeys.reduce((sortedPatterns, key) => {
            sortedPatterns[key] = patterns[key];
            return sortedPatterns;
        }, {});
    }

    getBuildRules (src) {
        const config = this.options.config;
        const rules = [];

        for (let pattern in config) {
            if (minimatch(src, pattern)) {
                rules.push({
                    pattern: pattern,
                    rule: this.sortByName(config[pattern]),
                });
            }
        }

        return rules;
    }

    getLIIPRules (src, images) {
        const config = this.options.config;
        const rules = [];

        // For standalone images
        images.forEach((values) => {
            if (values.width && values.height) {
                const breakpoint = values.src.match(/[@-](xs|sm|md|lg|xl|xxl|xxxl|xxxxl)/);

                const name = 'name' + (breakpoint ? '_' + breakpoint[1] : '');
                rules.push({
                    pattern: '',
                    code: `${ name }:
    format: webp
    quality: 90
    filters:
        thumbnail: { size: [ ${ values.width }, ${ values.height } ], mode: outbound }`
                });
            }
        });

        // For rules
        for (let pattern in config) {
            if (minimatch(src, pattern)) {
                const sortedPatterns = this.sortByName(config[pattern]);
                let code = '';

                each(sortedPatterns, (values, breakpoint) => {
                    const name = 'name' + breakpoint.replace(/[@-]/g, '_');

                    code += code ? '\n' : '';

                    if ('width' in values && 'height' in values) {
                        code += `${ name }:
    format: webp
    quality: 90
    filters:
        thumbnail: { size: [ ${ values.width }, ${ values.height } ], mode: outbound }
`;
                    } else if ('width' in values) {
                        code += `${ name }:
    format: webp
    quality: 90
    filters:
        relative_resize: { widen: ${ values.width } }
`;
                    } else if ('height' in values) {
                        code += `${ name }:
    format: webp
    quality: 90
    filters:
        relative_resize: { heighten: ${ values.height } }
`;
                    }
                });

                rules.push({
                    pattern: pattern,
                    code
                });
            }
        }

        return rules;
    }

    loadImageSize (src) {
        return new Promise((resolve) => {
            const img = document.createElement('img');
            img.src = src;
            img.onload = () => {
                resolve({
                    width: img.naturalWidth,
                    height: img.naturalHeight,
                });
            };
            img.onerror = () => {
                resolve();
            };
        });
    }

    async generateImages (info) {
        const images = [];

        if (info.standalone) {
            for (let i = 0; i < info.standalone.length ;i++) {
                const item = info.standalone[i];
                const comment = item.comment || '';

                if (!item.width && !item.height) {
                    const size = await this.loadImageSize(item.src);

                    if (size) {
                        item.width = size.width;
                        item.height = size.height;
                    }
                }

                if (item.width && item.height) {
                    images.push({
                        comment,
                        code: `{{ lazyImage('${ item.src }', {
    width: ${ item.width },
    height: ${ item.height },
    alt: '',
}) }}`});
                } else {
                    images.push({
                        comment,
                        code: `{{ lazyImage('${ item.src }', {
    width: ...,
    height: ...,
    alt: '',
}) }}`});
                }
            }
        }

        return images;
    }

    generatePicture (info) {
        const codes = [];

        if (info.responsive.length) {
            info.responsive.forEach((responsive) => {
                const comment = responsive.comment || '';
                let code = '{{ lazyPicture({';
                let copyCode = code;
                let width = 0;
                let height = 0;
                let ratiosMatch = true;
                let ratio = null;

                BREAKPOINT_SORT.forEach((breakpoint) => {
                    if (breakpoint in responsive) {
                        const item = responsive[breakpoint];

                        if (item.width && item.height) {
                            let newRatio = item.height / item.width;

                            if (!ratio) {
                                ratio = newRatio;
                                width = item.width;
                                height = item.height;
                            } else if (Math.abs(ratio - newRatio) > 0.002) {
                                ratiosMatch = false;
                            }
                        }
                    }
                });

                BREAKPOINT_SORT.forEach((breakpoint) => {
                    if (breakpoint in responsive) {
                        const item = responsive[breakpoint];

                        if (item.width && item.height && !ratiosMatch) {
                            code += `
    ${ breakpoint }: {
        src: '${ item.src }',
        width: ${ item.width },
        height: ${ item.height },
    },`;
                            copyCode = code;
                        } else {
                            let tooltip = `<span class="example-tooltip" tabindex="0">'${ item.src }'<span class="example-tooltip__content"><code>Generated image <br />width: ${ item.width } <br />height: ${ item.height }</code></span></span>`;

                            code += `
    ${ breakpoint }: ${ tooltip },`;

                            copyCode += `
    ${ breakpoint }: '${ item.src }',`;
                        }
                    }
                });

                if (width && height && ratiosMatch) {
                    let attributes = `
}, {
    width: ${ width },
    height: ${ height },
    alt: '',
}) }}`;
                    code += attributes;
                    copyCode += attributes;

                } else {
                    let attributes = `
}, {
    alt: '',
}) }}`;
                    code += attributes;
                    copyCode += attributes;
                }

                codes.push({
                    comment,
                    code,
                    copyCode,
                });
            });
        }

        return codes;
    }

    loadState () {
        const stateStr = localStorage.getItem('generatedImageListState');

        if (stateStr) {
            try {
                return JSON.parse(stateStr);
            } catch (err) {
                //
            }
        }

        return {};
    }
    getState (id) {
        return !!this.state[id];
    }
    setState (id, state) {
        this.state[id] = state;

        const stateStr = JSON.stringify(this.state);
        localStorage.setItem('generatedImageListState', stateStr);
    }
}

$.fn.generatedImageList = createPlugin(GeneratedImageList);
