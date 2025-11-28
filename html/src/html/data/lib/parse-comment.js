function getIndent (text) {
    return text ? (text.match(/^[\t\s]*/) || '') : '';
}

function parseBlock (text) {
    const match = text.match(/@([^\s\t]+)[\s\t]*(.*)?/);

    if (match) {
        return {
            name: match[1],
            value: match[2] || '',
            content: []
        };
    } else {
        return null;
    }
}

function removeCommonIndents (lines) {
    let indent = '';
    let indentSize = Number.MAX_SAFE_INTEGER;

    lines.forEach((line) => {
        if (line.trim()) {
            let lineIndent = getIndent(line);
            if (lineIndent.length < indentSize) {
                indentSize = lineIndent.length;
                indent = lineIndent;
            }
        }
    });

    return lines.map((line) => {
        return line.replace(indent, '');
    });
}

function finalizeBlock (block) {
    if (Array.isArray(block.content)) {
        block.content = removeCommonIndents(block.content).join('\n');

        if (!block.content && block.value && (block.name === 'demo' || block.name === 'example')) {
            block.content = block.value;
            block.value = '';
        }
    }
}

module.exports = function parseComment (text) {
    const comment = {
        title: '',
        description: ''
    };

    if (text) {
        let lines = text.replace(/\r/g, '').split(/\n/);

        // Remove "*" symbols
        lines = lines.map((line) => line.replace(/^\s*\/?\*+/, ''));

        // Remove common indents
        lines = removeCommonIndents(lines);

        // Remove empty lines in the begining
        /*
        let linesStart = 0;
        for (let i = 0; i < lines.length; i++) {
            if (!lines[i].trim()) {
                linesStart++;
            } else {
                break;
            }
        }

        lines = lines.slice(linesStart);
        */

        // Get title, description, etc.
        let isFirstLine = true;
        let isEmptyLine = false;
        let block = null;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];

            if (line[0] === '@') {
                // Start of new block
                if (block) {
                    finalizeBlock(block);
                }

                block = parseBlock(line);

                comment[block.name] = comment[block.name] || [];
                comment[block.name].push(block);

                isFirstLine = false;
            } else if (block) {
                // Inside the block, must be content
                block.content.push(line);
            } else if (line) {
                // Just a text
                if (isFirstLine || !isEmptyLine) {
                    // Title
                    comment.title += (comment.title ? '\n' : '') + line;
                } else {
                    // After title found an empty line, so it's a description
                    comment.description += (comment.description ? '\n' : '') + line;
                }

                isFirstLine = false;
            } else if (!isFirstLine) {
                // Found empty line
                isEmptyLine = true;
            }
        }

        if (block) {
            finalizeBlock(block);
        }
    }

    return comment;
};
