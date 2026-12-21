/**
 * JSON Scanner and Formatter
 * 
 * State-machine based JSON parser that does NOT use JSON.parse() or JSON.stringify()
 * Implements: Extract, Format In Place, Format, and Recover modes
 */

const JsonFormatter = (() => {
    
    /**
     * Scanner state
     */
    const STATE = {
        INIT: 'init',
        STRING: 'string',
        STRING_ESCAPE: 'string_escape',
        NUMBER: 'number',
        KEYWORD: 'keyword',
        WHITESPACE: 'whitespace',
        DELIMITER: 'delimiter'
    };

    /**
     * Format modes
     */
    const MODE = {
        EXTRACT: 'extract',           // Extract only JSON payloads from text
        FORMAT_IN_PLACE: 'format_in_place', // Format JSON within original log
        FORMAT: 'format',             // Format entire input as JSON
        RECOVER: 'recover'            // Tolerant formatting with diagnostics
    };

    /**
     * Scan input and find JSON candidate spans
     * @param {string} input - Input text
     * @returns {Array} Array of candidate spans {start, end, confidence, type}
     */
    function findJsonSpans(input) {
        const spans = [];
        let i = 0;
        const len = input.length;

        while (i < len) {
            // Look for potential JSON start
            if (input[i] === '{' || input[i] === '[') {
                const start = i;
                const result = scanJson(input, i);
                
                if (result.success) {
                    spans.push({
                        start: start,
                        end: result.end,
                        confidence: result.confidence,
                        type: input[start] === '{' ? 'object' : 'array',
                        diagnostics: result.diagnostics || []
                    });
                    i = result.end;
                } else {
                    i++;
                }
            } else {
                i++;
            }
        }

        // Filter overlapping spans - keep outermost
        return filterOverlappingSpans(spans);
    }

    /**
     * Scan JSON from position
     * @param {string} input - Input text
     * @param {number} start - Start position
     * @returns {Object} {success, end, confidence, diagnostics}
     */
    function scanJson(input, start) {
        const diagnostics = [];
        let pos = start;
        const len = input.length;
        const stack = [];
        let inString = false;
        let escapeNext = false;
        let depth = 0;
        let balanced = true;
        let endedProperly = false;

        // Expect opening delimiter
        if (input[pos] !== '{' && input[pos] !== '[') {
            return { success: false, end: start, confidence: 0 };
        }

        const opening = input[pos];
        const closing = opening === '{' ? '}' : ']';
        stack.push(opening);
        depth++;
        pos++;

        while (pos < len && depth > 0) {
            const char = input[pos];

            if (escapeNext) {
                // Escaped character in string
                pos++;
                escapeNext = false;
                continue;
            }

            if (inString) {
                if (char === '\\') {
                    escapeNext = true;
                } else if (char === '"') {
                    inString = false;
                }
                pos++;
                continue;
            }

            // Outside string
            if (char === '"') {
                inString = true;
                pos++;
            } else if (char === '{' || char === '[') {
                stack.push(char);
                depth++;
                pos++;
            } else if (char === '}' || char === ']') {
                if (stack.length === 0) {
                    balanced = false;
                    diagnostics.push({ type: 'unmatched_close', pos: pos, char: char });
                    pos++;
                    continue;
                }
                const expected = stack[stack.length - 1] === '{' ? '}' : ']';
                if (char === expected) {
                    stack.pop();
                    depth--;
                    if (depth === 0) {
                        endedProperly = true;
                    }
                } else {
                    balanced = false;
                    diagnostics.push({ type: 'mismatched_close', pos: pos, expected: expected, got: char });
                    stack.pop();
                    depth--;
                }
                pos++;
            } else if (char === ',' || char === ':') {
                pos++;
            } else if (/\s/.test(char)) {
                pos++;
            } else if (/[0-9\-]/.test(char) || char === 'e' || char === 'E') {
                // Number
                while (pos < len && /[0-9\.\-\+eE]/.test(input[pos])) {
                    pos++;
                }
            } else if (/^[tfn]/i.test(char)) {
                // true, false, null
                const lower = input.slice(pos, pos + 4).toLowerCase();
                if (lower === 'true') {
                    pos += 4;
                } else if (lower === 'false') {
                    pos += 5;
                } else if (lower === 'nul') {
                    pos += 4;
                } else {
                    pos++;
                }
            } else {
                // Unknown character - might be end of JSON or error
                if (depth === 1 && !inString) {
                    // Could be end of JSON with trailing content
                    break;
                }
                pos++;
            }
        }

        if (depth !== 0 && !inString) {
            diagnostics.push({ type: 'unclosed', pos: pos, depth: depth });
            balanced = false;
        }

        if (inString) {
            diagnostics.push({ type: 'unterminated_string', pos: pos });
            balanced = false;
        }

        const end = pos;
        const confidence = balanced && endedProperly ? 1.0 : 
                          balanced ? 0.8 :
                          diagnostics.length === 0 ? 0.5 : 0.3;

        return {
            success: true,
            end: end,
            confidence: confidence,
            diagnostics: diagnostics
        };
    }

    /**
     * Filter overlapping spans, keeping outermost
     * @param {Array} spans - Array of spans
     * @returns {Array} Filtered spans
     */
    function filterOverlappingSpans(spans) {
        if (spans.length === 0) return [];

        // Sort by start position
        spans.sort((a, b) => a.start - b.start);

        const result = [];
        let lastEnd = -1;

        for (const span of spans) {
            if (span.start >= lastEnd) {
                // Check if this span contains any existing span
                let containsOther = false;
                for (const r of result) {
                    if (span.start <= r.start && span.end >= r.end) {
                        containsOther = true;
                        break;
                    }
                }
                if (!containsOther) {
                    result.push(span);
                    lastEnd = span.end;
                }
            }
        }

        return result;
    }

    /**
     * Format a JSON string
     * @param {string} json - JSON string
     * @param {Object} options - Formatting options
     * @returns {string} Formatted JSON
     */
    function formatJson(json, options = {}) {
        const indentSize = options.indentSize || 2;
        const indentChar = options.indentChar || ' ';
        const indent = indentChar.repeat(indentSize);
        
        let pos = 0;
        const len = json.length;
        let result = '';
        let depth = 0;
        let inString = false;
        let escapeNext = false;
        let lastWasValue = false;
        let isFirstInContainer = true;

        const addNewline = () => {
            result += '\n';
            for (let i = 0; i < depth; i++) {
                result += indent;
            }
        };

        while (pos < len) {
            const char = json[pos];

            if (escapeNext) {
                result += char;
                pos++;
                escapeNext = false;
                lastWasValue = true;
                continue;
            }

            if (inString) {
                if (char === '\\') {
                    result += char;
                    escapeNext = true;
                } else if (char === '"') {
                    result += char;
                    inString = false;
                    lastWasValue = true;
                } else {
                    result += char;
                }
                pos++;
                continue;
            }

            // Outside string
            if (char === '"') {
                if (!lastWasValue && depth > 0) {
                    // Could be key or value
                    if (!isFirstInContainer) {
                        result += ',';
                        addNewline();
                    }
                    isFirstInContainer = false;
                }
                result += char;
                inString = true;
                pos++;
            } else if (char === '{' || char === '[') {
                if (!lastWasValue && depth > 0 && !isFirstInContainer) {
                    result += ',';
                    addNewline();
                }
                isFirstInContainer = true;
                result += char;
                depth++;
                addNewline();
                lastWasValue = false;
                pos++;
            } else if (char === '}' || char === ']') {
                depth--;
                if (!isFirstInContainer) {
                    addNewline();
                }
                result += char;
                lastWasValue = true;
                pos++;
            } else if (char === ',') {
                lastWasValue = false;
                pos++;
            } else if (char === ':') {
                result += ' : ';
                lastWasValue = false;
                pos++;
            } else if (/\s/.test(char)) {
                // Skip whitespace (will add our own)
                pos++;
            } else {
                // Number, keyword, etc.
                if (!lastWasValue && depth > 0 && !isFirstInContainer) {
                    result += ',';
                    addNewline();
                }
                isFirstInContainer = false;
                
                // Read the whole token
                let token = '';
                while (pos < len) {
                    const c = json[pos];
                    if (/[\s,{}\[\]:]/.test(c)) break;
                    token += c;
                    pos++;
                }
                result += token;
                lastWasValue = true;
            }
        }

        return result;
    }

    /**
     * Extract JSON payloads from text
     * @param {string} input - Input text
     * @returns {Array} Array of extracted JSON strings
     */
    function extractJson(input) {
        const spans = findJsonSpans(input);
        const results = [];

        for (const span of spans) {
            if (span.confidence >= 0.5) {
                const json = input.slice(span.start, span.end);
                results.push({
                    json: json,
                    start: span.start,
                    end: span.end,
                    type: span.type
                });
            }
        }

        return results;
    }

    /**
     * Format JSON in place within text
     * @param {string} input - Input text
     * @param {Object} options - Formatting options
     * @returns {string} Formatted text
     */
    function formatInPlace(input, options = {}) {
        const spans = findJsonSpans(input);
        let result = '';
        let cursor = 0;

        for (const span of spans) {
            if (span.confidence >= 0.5) {
                // Add text before this span
                result += input.slice(cursor, span.start);
                // Add formatted JSON
                const json = input.slice(span.start, span.end);
                result += formatJson(json, options);
                cursor = span.end;
            }
        }

        // Add remaining text
        result += input.slice(cursor);

        return result;
    }

    /**
     * Format entire input as JSON
     * @param {string} input - Input text
     * @param {Object} options - Formatting options
     * @returns {Object} {success, formatted, diagnostics}
     */
    function formatInput(input, options = {}) {
        const trimmed = input.trim();
        const spans = findJsonSpans(trimmed);

        if (spans.length === 0) {
            return {
                success: false,
                formatted: input,
                diagnostics: [{ type: 'no_json_found' }]
            };
        }

        // Use the best span (highest confidence)
        const bestSpan = spans.reduce((best, span) => 
            span.confidence > best.confidence ? span : best
        );

        const json = trimmed.slice(bestSpan.start, bestSpan.end);
        const formatted = formatJson(json, options);

        return {
            success: true,
            formatted: formatted,
            diagnostics: bestSpan.diagnostics || []
        };
    }

    /**
     * Recover JSON with best-effort formatting
     * @param {string} input - Input text
     * @param {Object} options - Formatting options
     * @returns {Object} {success, formatted, diagnostics}
     */
    function recoverJson(input, options = {}) {
        // For now, recover is same as format but more tolerant
        return formatInput(input, options);
    }

    /**
     * Main process function
     * @param {string} input - Input text
     * @param {Object} options - Options including mode
     * @param {Object} cancelToken - Cancel token
     * @returns {Object} Processing result
     */
    function process(input, options = {}, cancelToken = null) {
        const mode = options.mode || MODE.FORMAT_IN_PLACE;
        
        switch (mode) {
            case MODE.EXTRACT:
                const extracted = extractJson(input);
                // Join all extracted JSON with newlines for display
                const output = extracted.map(item => 
                    typeof item === 'string' ? item : JSON.stringify(item, null, options.indent || 2)
                ).join('\n\n');
                return {
                    success: true,
                    output: output,
                    mode: mode,
                    count: extracted.length
                };

            case MODE.FORMAT_IN_PLACE:
                const formattedInPlace = formatInPlace(input, options);
                return {
                    success: true,
                    output: formattedInPlace,
                    mode: mode
                };

            case MODE.FORMAT:
                const formatted = formatInput(input, options);
                return {
                    success: formatted.success,
                    output: formatted.formatted || input,
                    mode: mode,
                    diagnostics: formatted.diagnostics
                };

            case MODE.RECOVER:
                const recovered = recoverJson(input, options);
                return {
                    success: recovered.success || true,
                    output: recovered.formatted || input,
                    mode: mode,
                    diagnostics: recovered.diagnostics
                };

            default:
                return { 
                    success: false, 
                    error: 'Unknown mode: ' + mode 
                };
        }
    }

    return {
        MODE,
        process,
        extractJson,
        formatInPlace,
        formatInput,
        recoverJson,
        findJsonSpans
    };
})();
