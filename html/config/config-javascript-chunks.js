/**
 * This is a configuration for webpack.optimization.splitChunks to force specific files into separate chunks
 * Eg. so that all ThreeJS related stuff is in a separate chunk (separate .js file)
 */

const CHUNKS = {
    // threejs.js chunk
    'threejs': [
        '/node_modules/stats.js',
        '/node_modules/lil-gui/',
        '/node_modules/postprocessing/',
        '/node_modules/camera-controls/',
        '/node_modules/tweakpane/',
        '/node_modules/three/',
    ],
};

/**
 * Returns chunk name for the module
 * @param {object} module Module
 * @returns {string|null} Chunk name for the module, otherwise null
 */
function getModuleChunkName(module) {
    if (module.resource) {
        for (const name in CHUNKS) {
            const modules = CHUNKS[name];
            for (let i = 0; i < modules.length; i++) {
                const moduleName = modules[i];
                const moduleNameWindows = moduleName.replace(/\//g, '\\');

                if (module.resource.includes(moduleName) || module.resource.includes(moduleNameWindows)) {
                    return name;
                }
            }
        }
    }

    return null;
}

module.exports = {
    runtimeChunk: {
        name: 'shared'
    },
    splitChunks: {
        cacheGroups: {
            default: false,
            vendor: false,

            // ThreeJS chunk
            threejs: {
                name: 'threejs',
                chunks: 'all',
                reuseExistingChunk: true,
                test (module) {
                    return getModuleChunkName(module) === 'threejs';
                }
            },

            // Shared chunk
            shared: {
                name: 'shared',
                chunks: 'all',
                minChunks: 3,
                enforce: true,
                test (module) {
                    return !getModuleChunkName(module);
                }
            }
        }
    }
};
