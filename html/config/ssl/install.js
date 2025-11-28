/* global __dirname */
const os = require('os');
const path = require('path');

if (os.platform() === 'win32') {
    // Instructions for windows
    console.log('To install local development SSL certificate on Windows see instructions in html/README.md');
} else {
    require('child_process').exec(path.resolve(__dirname, 'install'), (error, stdout, stderr) => {
        if (stdout) {
            console.log(stdout);
        }
        if (stderr) {
            console.log(stderr);
        }
        if (error !== null) {
            console.log(`Certificate install error: ${error}`);
        }
    });
}
