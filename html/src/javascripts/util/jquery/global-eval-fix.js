// This is a copy of https://github.com/jquery/jquery/blob/main/src/core/DOMEval.js
// Kaspars Zuks @2025.03.12: fixed error if script removes itself from the DOM
import $ from 'common/jquery';

var preservedScriptAttributes = {
    type: true,
    src: true,
    nonce: true,
    noModule: true,
};

function DOMEval(code, node, doc) {
    doc = doc || document;

    const script = doc.createElement('script');

    script.text = code;
    for (let i in preservedScriptAttributes) {
        if (node && node[i]) {
            script[i] = node[i];
        }
    }

    doc.head.appendChild(script);

    if (doc.head.appendChild(script).parentNode) {
        script.parentNode.removeChild(script);
    }
}

$.globalEval = function (code, options, doc) {
    DOMEval(code, { nonce: options && options.nonce }, doc);
};
