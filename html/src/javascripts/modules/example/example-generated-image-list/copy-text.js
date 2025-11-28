function copyTextFallback(text) {
    // Using textarea
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.classList.add('sr-only');
    document.body.appendChild(textarea);

    textarea.select();
    document.execCommand('copy');

    requestAnimationFrame(() => {
        document.body.removeChild(textarea);
    });
}

function checkPermissions() {
    return navigator.permissions.query({ name: 'clipboard-write' }).then(
        (result) => {
            if (result.state === 'granted' || result.state === 'prompt') {
                return true;
            } else {
                return false;
            }
        },
        () => {
            return null;
        },
    );
}

export default function copyText(text) {
    checkPermissions().then((status) => {
        if ((status === true || status === null) && navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(
                () => {},
                () => {
                    // Copying failed, use fallback
                    copyTextFallback(text);
                },
            );
        } else {
            // No persmissions or there's missing API
            copyTextFallback(text);
        }
    });
}
