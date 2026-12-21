/**
 * XML Scanner and Formatter
 * 
 * State-machine based XML parser that does NOT use DOMParser or XMLSerializer
 * Implements: Extract and Format In Place modes
 */

const XmlFormatter = (() => {
    
    /**
     * Scanner state
     */
    const STATE = {
        INIT: 'init',
        TAG_NAME: 'tag_name',
        ATTR_NAME: 'attr_name',
        ATTR_VALUE: 'attr_value',
        ATTR_VALUE_SINGLE: 'attr_value_single',
        TEXT: 'text',
        COMMENT: 'comment',
        CDATA: 'cdata',
        PROC_INSTR: 'proc_instr',
        WHITESPACE: 'whitespace'
    };

    /**
     * Format modes
     */
    const MODE = {
        EXTRACT: 'extract',           // Extract only XML fragments from text
        FORMAT_IN_PLACE: 'format_in_place' // Format XML within original log
    };

    /**
     * Elements that should not have their content indented
     * (text-bearing or mixed-content elements)
     */
    const PREVERSE_ELEMENTS = new Set([
        'pre', 'script', 'style', 'textarea', 'code'
    ]);

    /**
     * Scan input and find XML candidate spans
     * @param {string} input - Input text
     * @returns {Array} Array of candidate spans {start, end, confidence, type}
     */
    function findXmlSpans(input) {
        const spans = [];
        let i = 0;
        const len = input.length;

        while (i < len) {
            // Look for potential XML start tag
            if (input[i] === '<' && input[i + 1] !== '<' && input[i + 1] !== '/') {
                // Skip comments and CDATA for fragment detection
                if (input.substring(i, i + 4) !== '<!--' && 
                    input.substring(i, i + 9) !== '<![CDATA[') {
                    
                    // Check if it looks like a tag (not just < in text)
                    const tagMatch = input.substring(i).match(/^<([a-zA-Z][a-zA-Z0-9\-_:]*)(\s|>)/);
                    if (tagMatch) {
                        const start = i;
                        const result = scanXml(input, i);
                        
                        if (result.success && result.end > start + 1) {
                            spans.push({
                                start: start,
                                end: result.end,
                                confidence: result.confidence,
                                type: 'element',
                                rootElement: result.rootElement || '',
                                diagnostics: result.diagnostics || []
                            });
                            i = result.end;
                        } else {
                            i++;
                        }
                    } else {
                        i++;
                    }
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
     * Filter overlapping spans, keeping the outermost complete ones
     */
    function filterOverlappingSpans(spans) {
        if (spans.length <= 1) return spans;

        const filtered = [];
        spans.forEach(span => {
            let overlaps = false;
            for (let i = 0; i < filtered.length; i++) {
                const existing = filtered[i];
                // Check if spans overlap
                if (span.start < existing.end && span.end > existing.start) {
                    // Keep the larger one
                    if (span.end - span.start > existing.end - existing.start) {
                        filtered[i] = span;
                    }
                    overlaps = true;
                    break;
                }
            }
            if (!overlaps) {
                filtered.push(span);
            }
        });

        return filtered.sort((a, b) => a.start - b.start);
    }

    /**
     * Scan XML from position
     * @param {string} input - Input text
     * @param {number} start - Start position
     * @returns {Object} {success, end, confidence, rootElement, diagnostics}
     */
    function scanXml(input, start) {
        const diagnostics = [];
        let pos = start;
        const len = input.length;
        const tagStack = [];
        let balanced = true;
        let confidence = 1.0;

        // Parse opening tag
        const openTag = parseTag(input, pos);
        if (!openTag.success) {
            return { success: false, end: start, confidence: 0 };
        }

        pos = openTag.end;
        tagStack.push(openTag.name);
        const rootElement = openTag.name;

        // If self-closing, we're done
        if (openTag.selfClosing) {
            return {
                success: true,
                end: pos,
                confidence: 1.0,
                rootElement: rootElement
            };
        }

        // Parse content until matching close tag
        while (pos < len && tagStack.length > 0) {
            // Skip whitespace
            const beforeTag = skipWhitespace(input, pos);
            pos = beforeTag.end;

            if (pos >= len) {
                balanced = false;
                confidence = 0.5;
                diagnostics.push('Unclosed root element');
                break;
            }

            // Check for closing tag
            if (input[pos] === '<' && input[pos + 1] === '/') {
                const closeTag = parseCloseTag(input, pos);
                if (closeTag.success) {
                    const expectedTag = tagStack[tagStack.length - 1];
                    if (closeTag.name === expectedTag) {
                        tagStack.pop();
                        pos = closeTag.end;
                    } else {
                        diagnostics.push(`Mismatched tag: expected </${expectedTag}>, got </${closeTag.name}>`);
                        balanced = false;
                        confidence = 0.7;
                        pos = closeTag.end;
                    }
                } else {
                    pos++;
                }
            }
            // Check for nested opening tag
            else if (input[pos] === '<') {
                const nestedTag = parseTag(input, pos);
                if (nestedTag.success) {
                    if (!nestedTag.selfClosing) {
                        tagStack.push(nestedTag.name);
                    }
                    pos = nestedTag.end;
                } else {
                    // Could be text content starting with <
                    pos++;
                }
            }
            // Skip text content
            else {
                const textEnd = findTextEnd(input, pos);
                pos = textEnd;
            }
        }

        if (tagStack.length > 0) {
            balanced = false;
            confidence = 0.5;
            diagnostics.push(`Unclosed elements: ${tagStack.join(', ')}`);
        }

        return {
            success: true,
            end: pos,
            confidence: confidence,
            rootElement: rootElement,
            diagnostics: diagnostics
        };
    }

    /**
     * Parse an opening tag
     * @param {string} input - Input text
     * @param {number} pos - Current position
     * @returns {Object} {success, end, name, selfClosing, attributes}
     */
    function parseTag(input, pos) {
        const len = input.length;
        
        // Expect <
        if (input[pos] !== '<') {
            return { success: false, end: pos };
        }
        pos++;

        // Skip whitespace
        while (pos < len && /\s/.test(input[pos])) {
            pos++;
        }

        // Parse tag name
        const nameMatch = input.substring(pos).match(/^[a-zA-Z][a-zA-Z0-9\-_:]*/);
        if (!nameMatch) {
            return { success: false, end: pos };
        }

        const name = nameMatch[0];
        pos += name.length;

        // Parse attributes
        const attributes = {};
        while (pos < len) {
            // Skip whitespace
            while (pos < len && /\s/.test(input[pos])) {
                pos++;
            }

            if (pos >= len) break;

            // Check for end of tag
            if (input[pos] === '/') {
                pos++;
                if (input[pos] === '>') {
                    return {
                        success: true,
                        end: pos + 1,
                        name: name,
                        selfClosing: true,
                        attributes: attributes
                    };
                }
            } else if (input[pos] === '>') {
                return {
                    success: true,
                    end: pos + 1,
                    name: name,
                    selfClosing: false,
                    attributes: attributes
                };
            } else {
                // Parse attribute
                const attr = parseAttribute(input, pos);
                if (attr.success) {
                    attributes[attr.name] = attr.value;
                    pos = attr.end;
                } else {
                    break;
                }
            }
        }

        return { success: false, end: pos };
    }

    /**
     * Parse a closing tag
     * @param {string} input - Input text
     * @param {number} pos - Current position
     * @returns {Object} {success, end, name}
     */
    function parseCloseTag(input, pos) {
        // Expect </
        if (input.substring(pos, pos + 2) !== '</') {
            return { success: false, end: pos };
        }
        pos += 2;

        // Parse tag name
        const nameMatch = input.substring(pos).match(/^[a-zA-Z][a-zA-Z0-9\-_:]*/);
        if (!nameMatch) {
            return { success: false, end: pos };
        }

        const name = nameMatch[0];
        pos += name.length;

        // Skip whitespace
        while (pos < input.length && /\s/.test(input[pos])) {
            pos++;
        }

        // Expect >
        if (input[pos] === '>') {
            return {
                success: true,
                end: pos + 1,
                name: name
            };
        }

        return { success: false, end: pos };
    }

    /**
     * Parse an attribute
     * @param {string} input - Input text
     * @param {number} pos - Current position
     * @returns {Object} {success, end, name, value}
     */
    function parseAttribute(input, pos) {
        // Parse attribute name
        const nameMatch = input.substring(pos).match(/^[a-zA-Z][a-zA-Z0-9\-_:\.]*/);
        if (!nameMatch) {
            return { success: false, end: pos };
        }

        const name = nameMatch[0];
        pos += name.length;

        // Skip whitespace
        while (pos < input.length && /\s/.test(input[pos])) {
            pos++;
        }

        // Expect =
        if (input[pos] !== '=') {
            // Boolean attribute
            return {
                success: true,
                end: pos,
                name: name,
                value: ''
            };
        }
        pos++;

        // Skip whitespace
        while (pos < input.length && /\s/.test(input[pos])) {
            pos++;
        }

        // Parse attribute value
        if (input[pos] === '"' || input[pos] === "'") {
            const quote = input[pos];
            pos++;
            let value = '';
            while (pos < input.length && input[pos] !== quote) {
                if (input[pos] === '&') {
                    // Entity reference
                    const entityEnd = input.indexOf(';', pos);
                    if (entityEnd !== -1) {
                        value += input.substring(pos, entityEnd + 1);
                        pos = entityEnd + 1;
                    } else {
                        value += input[pos];
                        pos++;
                    }
                } else {
                    value += input[pos];
                    pos++;
                }
            }
            if (pos < input.length) {
                pos++; // Skip closing quote
            }
            return {
                success: true,
                end: pos,
                name: name,
                value: value
            };
        }

        return { success: false, end: pos };
    }

    /**
     * Skip whitespace and return new position
     */
    function skipWhitespace(input, pos) {
        while (pos < input.length && /\s/.test(input[pos])) {
            pos++;
        }
        return { end: pos, text: input.substring(pos) };
    }

    /**
     * Find end of text content (until next tag)
     */
    function findTextEnd(input, pos) {
        while (pos < input.length && input[pos] !== '<') {
            pos++;
        }
        return pos;
    }

    /**
     * Format XML with proper indentation
     * @param {string} xml - XML string
     * @param {number} indentSize - Indent size in spaces
     * @returns {string} Formatted XML
     */
    function formatXml(xml, indentSize = 4) {
        const indent = ' '.repeat(indentSize);
        let result = '';
        let depth = 0;
        let pos = 0;
        const len = xml.length;

        while (pos < len) {
            // Skip whitespace
            const beforeWhitespace = pos;
            while (pos < len && /\s/.test(xml[pos])) {
                pos++;
            }
            
            // Add newline if we have whitespace and result has content
            if (pos > beforeWhitespace && result.trim()) {
                result += '\n';
                for (let i = 0; i < depth; i++) {
                    result += indent;
                }
            }

            if (pos >= len) break;

            // Check for opening tag
            if (xml[pos] === '<') {
                // Check for closing tag
                if (xml[pos + 1] === '/') {
                    const closeTag = parseCloseTag(xml, pos);
                    if (closeTag.success) {
                        // Decrease indent if this closes an element
                        depth--;
                        if (depth < 0) depth = 0;
                        result += xml.substring(pos, closeTag.end);
                        pos = closeTag.end;
                    } else {
                        result += xml[pos];
                        pos++;
                    }
                }
                // Check for comment
                else if (xml.substring(pos, pos + 4) === '<!--') {
                    const commentEnd = xml.indexOf('-->', pos);
                    if (commentEnd !== -1) {
                        result += xml.substring(pos, commentEnd + 3);
                        pos = commentEnd + 3;
                    } else {
                        result += xml[pos];
                        pos++;
                    }
                }
                // Check for CDATA
                else if (xml.substring(pos, pos + 9) === '<![CDATA[') {
                    const cdataEnd = xml.indexOf(']]>', pos);
                    if (cdataEnd !== -1) {
                        result += xml.substring(pos, cdataEnd + 3);
                        pos = cdataEnd + 3;
                    } else {
                        result += xml[pos];
                        pos++;
                    }
                }
                // Check for processing instruction or declaration
                else if (xml[pos + 1] === '?') {
                    const piEnd = xml.indexOf('?>', pos);
                    if (piEnd !== -1) {
                        result += xml.substring(pos, piEnd + 2);
                        pos = piEnd + 2;
                    } else {
                        result += xml[pos];
                        pos++;
                    }
                }
                // Regular opening tag
                else {
                    const openTag = parseTag(xml, pos);
                    if (openTag.success) {
                        result += xml.substring(pos, openTag.end);
                        pos = openTag.end;
                        
                        // Increase indent if not self-closing
                        if (!openTag.selfClosing && !PREVERSE_ELEMENTS.has(openTag.name.toLowerCase())) {
                            depth++;
                        }
                    } else {
                        result += xml[pos];
                        pos++;
                    }
                }
            }
            // Text content
            else {
                const textEnd = findTextEnd(xml, pos);
                const text = xml.substring(pos, textEnd).trim();
                if (text) {
                    result += text;
                }
                pos = textEnd;
            }
        }

        return result.trim();
    }

    /**
     * Process XML based on mode
     * @param {string} input - Input text
     * @param {Object} options - Processing options including mode
     * @param {Object} cancelToken - Cancel token
     * @returns {Object} Processing result
     */
    function process(input, options = {}, cancelToken = null) {
        const mode = options.mode || MODE.FORMAT_IN_PLACE;
        const indentSize = options.indent || 4;
        const spans = findXmlSpans(input);

        console.log(`[XML Scanner] Found ${spans.length} XML fragment(s)`, spans);

        if (mode === MODE.EXTRACT) {
            // Extract mode - output only XML fragments
            if (spans.length === 0) {
                return {
                    success: false,
                    mode: 'extract',
                    count: 0,
                    results: []
                };
            }

            const results = spans.map(span => ({
                xml: input.substring(span.start, span.end),
                rootElement: span.rootElement,
                confidence: span.confidence
            }));

            const output = results.map(r => r.xml).join('\n\n');
            return {
                success: true,
                mode: 'extract',
                output: output,
                count: results.length
            };
        }

        // Format In Place mode - format XML within original text
        if (spans.length === 0) {
            return {
                success: false,
                mode: 'format_in_place',
                output: input,
                error: 'No XML found in input'
            };
        }

        // Build output with formatted XML
        let output = '';
        let lastEnd = 0;

        for (const span of spans) {
            // Add text before this span
            output += input.substring(lastEnd, span.start);
            
            // Format and add the XML
            const xmlContent = input.substring(span.start, span.end);
            const formattedXml = formatXml(xmlContent, indentSize);
            output += formattedXml;
            
            lastEnd = span.end;
        }

        // Add remaining text
        output += input.substring(lastEnd);

        return {
            success: true,
            mode: 'format_in_place',
            output: output,
            count: spans.length
        };
    }

    return {
        process: process,
        findXmlSpans: findXmlSpans,
        formatXml: formatXml,
        MODE: MODE
    };

})();
