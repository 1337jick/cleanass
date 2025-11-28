import escape from 'lodash/escape';

function trimEmptyLinesStart(lines) {
    for (let i = 0; i < lines.length; i++) {
        if (lines[i].trim()) {
            return lines.slice(i);
        }
    }
    return lines;
}
function trimEmptyLines(lines) {
    return trimEmptyLinesStart(trimEmptyLinesStart(lines).reverse()).reverse();
}

export default function exampleCode(code) {
    const lines = trimEmptyLines(code.split('\n'));
    const formatted = lines.map((line) => {
        return `<span class="example-code__line">${line.trim() ? escape(line) : '&nbsp'}</span>`;
    });

    return `<div class="example-code"><pre class="example-code__block">${formatted.join('')}</pre></div>`;
}
