/**
 * SQL Formatter
 * 
 * Best-effort SQL formatter with T-SQL focus
 * Implements tokenization and formatting without full SQL parsing
 */

const SqlFormatter = (() => {
    
    /**
     * SQL Keywords that should trigger line breaks
     */
    const KEYWORDS = {
        // Data Query
        SELECT: true, FROM: true, WHERE: true, AND: true, OR: true, NOT: true,
        AS: true, DISTINCT: true, ALL: true, INNER: true, LEFT: true, RIGHT: true,
        FULL: true, OUTER: true, JOIN: true, ON: true, CROSS: true, APPLY: true,
        
        // Data Manipulation
        INSERT: true, UPDATE: true, DELETE: true, MERGE: true, INTO: true,
        SET: true, VALUES: true, DEFAULT: true, NULL: true,
        
        // Aggregation
        GROUP: true, BY: true, HAVING: true, ORDER: true,
        COUNT: true, SUM: true, AVG: true, MIN: true, MAX: true,
        UNION: true, INTERSECT: true, EXCEPT: true,
        
        // Control Flow
        CASE: true, WHEN: true, THEN: true, ELSE: true, END: true,
        IF: true, ELSE: true, BEGIN: true, END: true, WHILE: true,
        BREAK: true, CONTINUE: true, RETURN: true,
        
        // T-SQL specific
        WITH: true, RECURSIVE: true, GO: true,
        EXEC: true, EXECUTE: true,
        CREATE: true, ALTER: true, DROP: true, TRUNCATE: true,
        TABLE: true, VIEW: true, INDEX: true, PROCEDURE: true, FUNCTION: true,
        TRIGGER: true, CONSTRAINT: true, PRIMARY: true, FOREIGN: true,
        KEY: true, CHECK: true, UNIQUE: true,
        
        // Data types
        INT: true, BIGINT: true, SMALLINT: true, TINYINT: true,
        VARCHAR: true, NVARCHAR: true, CHAR: true, NCHAR: true,
        TEXT: true, NTEXT: true, BINARY: true, VARBINARY: true,
        DATE: true, TIME: true, DATETIME: true, DATETIME2: true,
        DECIMAL: true, NUMERIC: true, MONEY: true, SMALLMONEY: true,
        BIT: true, BOOLEAN: true, FLOAT: true, REAL: true,
        UNIQUEIDENTIFIER: true, XML: true, JSON: true,
        
        // Operators
        IS: true, LIKE: true, IN: true, BETWEEN: true, EXISTS: true,
        NULLIF: true, COALESCE: true, CAST: true, CONVERT: true,
        TOP: true, OFFSET: true, FETCH: true, NEXT: true,
        ASC: true, DESC: true,
        
        // Table hints
        NOLOCK: true, WITHNOLOCK: true, READUNCOMMITTED: true,
        UPDLOCK: true, HOLDLOCK: true, READCOMMITTED: true,
        REPEATABLEREAD: true, SERIALIZABLE: true,
        SPATIAL: true, PERSISTED: true
    };

    /**
     * Scan a string and return its end position (handling escapes)
     * @param {string} input - Input text
     * @param {number} start - Start position (after opening quote)
     * @param {string} quote - Quote character (' or ")
     * @returns {number} End position (after closing quote)
     */
    function scanString(input, start, quote) {
        let i = start;
        while (i < input.length) {
            const char = input[i];
            
            if (char === quote) {
                // Check for escaped quote ('' in SQL)
                if (input[i + 1] === quote) {
                    i += 2; // Skip escaped quote
                } else {
                    return i + 1; // End of string
                }
            } else {
                i++;
            }
        }
        return i; // End of input (unclosed string)
    }

    /**
     * Scan a bracketed identifier and return its end position
     * @param {string} input - Input text
     * @param {number} start - Start position (after opening bracket)
     * @returns {number} End position (after closing bracket)
     */
    function scanBracketedIdentifier(input, start) {
        let i = start;
        while (i < input.length) {
            if (input[i] === ']') {
                // Check for escaped bracket (]])
                if (input[i + 1] === ']') {
                    i += 2; // Skip escaped bracket
                } else {
                    return i + 1; // End of identifier
                }
            } else {
                i++;
            }
        }
        return i; // End of input (unclosed bracket)
    }

    /**
     * Tokenize SQL input
     * @param {string} input - SQL text
     * @returns {Array} Array of tokens
     */
    function tokenize(input) {
        const tokens = [];
        let i = 0;
        const len = input.length;
        
        while (i < len) {
            // Skip whitespace
            if (/\s/.test(input[i])) {
                let start = i;
                while (i < len && /\s/.test(input[i])) i++;
                // Don't store whitespace tokens
                continue;
            }
            
            // Single-quoted string
            if (input[i] === "'") {
                const start = i;
                i = scanString(input, i + 1, "'");
                tokens.push({ type: 'string', value: input.slice(start, i) });
                continue;
            }
            
            // Double-quoted identifier/string
            if (input[i] === '"') {
                const start = i;
                i = scanString(input, i + 1, '"');
                tokens.push({ type: 'string', value: input.slice(start, i) });
                continue;
            }
            
            // Bracketed identifier (T-SQL)
            if (input[i] === '[') {
                const start = i;
                i = scanBracketedIdentifier(input, i + 1);
                tokens.push({ type: 'identifier', value: input.slice(start, i) });
                continue;
            }
            
            // Line comment (-- to end of line)
            if (input[i] === '-' && input[i + 1] === '-') {
                const start = i;
                while (i < len && input[i] !== '\n') i++;
                tokens.push({ type: 'comment', value: input.slice(start, i) });
                continue;
            }
            
            // Block comment (/* ... */)
            if (input[i] === '/' && input[i + 1] === '*') {
                const start = i;
                i += 2;
                while (i < len && !(input[i] === '*' && input[i + 1] === '/')) {
                    i++;
                }
                i += 2; // Skip */
                tokens.push({ type: 'comment', value: input.slice(start, i) });
                continue;
            }
            
            // Number (including decimals)
            if (/\d/.test(input[i]) || (input[i] === '.' && /\d/.test(input[i + 1]))) {
                const start = i;
                while (i < len && (/\d/.test(input[i]) || input[i] === '.')) i++;
                tokens.push({ type: 'number', value: input.slice(start, i) });
                continue;
            }
            
            // Parameter (@param in T-SQL, :param in other dialects)
            if (input[i] === '@' || input[i] === ':' || input[i] === '?') {
                const start = i;
                i++;
                while (i < len && /[\w@]/.test(input[i])) i++;
                tokens.push({ type: 'parameter', value: input.slice(start, i) });
                continue;
            }
            
            // Operators and punctuation
            if (['(', ')', ',', ';', '*', '+', '-', '/', '=', '<', '>', '!', '%', '&', '|', '.'].includes(input[i])) {
                const start = i;
                // Check for multi-char operators
                const twoChar = input.slice(i, i + 2);
                if (['<=', '>=', '<>', '<=>', '!=', '||', '&&', '::'].includes(twoChar)) {
                    tokens.push({ type: 'operator', value: twoChar });
                    i += 2;
                } else {
                    tokens.push({ type: 'operator', value: input[i] });
                    i++;
                }
                continue;
            }
            
            // Identifier or keyword
            if (/\w/.test(input[i])) {
                const start = i;
                while (i < len && /[\w$]/.test(input[i])) i++;
                const value = input.slice(start, i);
                const upperValue = value.toUpperCase();
                
                // Check if it's a keyword
                if (KEYWORDS[upperValue]) {
                    tokens.push({ type: 'keyword', value: upperValue });
                } else {
                    tokens.push({ type: 'identifier', value });
                }
                continue;
            }
            
            // Unknown character - skip
            i++;
        }
        
        return tokens;
    }

    /**
     * Format SQL tokens into pretty-printed SQL
     * @param {Array} tokens - Token array
     * @param {Object} options - Formatting options
     * @returns {string} Formatted SQL
     */
    function formatTokens(tokens, options = {}) {
        const indentSize = options.indentSize || 4;
        const uppercaseKeywords = options.uppercaseKeywords !== false;
        const indentStr = ' '.repeat(indentSize);
        
        let indentLevel = 0;
        const lines = [];
        let currentLine = [];
        
        function flushLine() {
            if (currentLine.length > 0) {
                lines.push(indentStr.repeat(indentLevel) + currentLine.join(' '));
                currentLine = [];
            }
        }
        
        function addToken(token) {
            let value = token.value;
            
            // Uppercase keywords if enabled
            if (token.type === 'keyword' && uppercaseKeywords) {
                value = value.toUpperCase();
            }
            
            currentLine.push(value);
        }
        
        for (let i = 0; i < tokens.length; i++) {
            const token = tokens[i];
            const nextToken = tokens[i + 1];
            
            // Handle comments
            if (token.type === 'comment') {
                flushLine();
                lines.push(indentStr.repeat(indentLevel) + token.value.trim());
                continue;
            }
            
            // Handle parentheses
            if (token.type === 'operator' && token.value === '(') {
                // Don't add newline before ( if current line is empty
                if (currentLine.length === 0) {
                    addToken(token);
                    indentLevel++;
                } else {
                    addToken(token);
                    flushLine();
                    indentLevel++;
                }
                continue;
            }
            
            if (token.type === 'operator' && token.value === ')') {
                indentLevel = Math.max(0, indentLevel - 1);
                // If current line has content, start new line
                if (currentLine.length > 0) {
                    flushLine();
                }
                addToken(token);
                continue;
            }
            
            // Handle commas
            if (token.type === 'operator' && token.value === ',') {
                addToken(token);
                flushLine();
                continue;
            }
            
            // Handle semicolons
            if (token.type === 'operator' && token.value === ';') {
                addToken(token);
                flushLine();
                // Add blank line after statement
                lines.push('');
                continue;
            }
            
            // Handle keywords that should start new lines
            if (token.type === 'keyword') {
                const keyword = token.value.toUpperCase();
                
                // SELECT starts the column list - increase indent for columns
                if (keyword === 'SELECT') {
                    // Only flush line if we're not at the very start
                    if (lines.length > 0 && lines[lines.length - 1].trim() !== '') {
                        flushLine();
                    }
                    indentLevel++;
                    addToken(token);
                    continue;
                }
                
                // FROM decreases indent (end of column list) and stays at base level
                if (keyword === 'FROM') {
                    flushLine();
                    indentLevel = Math.max(0, indentLevel - 1);
                    addToken(token);
                    continue;
                }
                
                // WHERE, GROUP BY, HAVING, ORDER BY stay at base level
                if (['WHERE', 'HAVING'].includes(keyword)) {
                    flushLine();
                    indentLevel = Math.max(0, indentLevel - 1);
                    addToken(token);
                    continue;
                }
                
                // JOIN types (INNER, LEFT, RIGHT, OUTER, FULL, CROSS) stay on same line as JOIN
                if (['INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'CROSS', 'NATURAL'].includes(keyword)) {
                    addToken(token);
                    continue;
                }
                
                // JOIN stays at base level, but don't break if previous token was a JOIN type
                if (keyword === 'JOIN') {
                    // Check if previous token was a JOIN type keyword
                    const prevToken = tokens[i - 1];
                    const prevKeyword = prevToken && prevToken.type === 'keyword' ? prevToken.value.toUpperCase() : '';
                    const isJoinType = ['INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'CROSS', 'NATURAL'].includes(prevKeyword);
                    
                    // Only flush line if previous token wasn't a JOIN type
                    if (!isJoinType) {
                        flushLine();
                        indentLevel = Math.max(0, indentLevel - 1);
                    }
                    addToken(token);
                    continue;
                }
                
                if (keyword === 'ON') {
                    flushLine();
                    // ON can stay at current level for JOIN conditions
                    addToken(token);
                    continue;
                }
                
                // ORDER BY stays at base level
                if (keyword === 'ORDER' && nextToken && nextToken.type === 'keyword' && nextToken.value === 'BY') {
                    flushLine();
                    indentLevel = Math.max(0, indentLevel - 1);
                    addToken(token);
                    i++; // Skip BY token
                    addToken(tokens[i]);
                    continue;
                }
                
                // GROUP BY stays at base level
                if (keyword === 'GROUP' && nextToken && nextToken.type === 'keyword' && nextToken.value === 'BY') {
                    flushLine();
                    indentLevel = Math.max(0, indentLevel - 1);
                    addToken(token);
                    i++; // Skip BY token
                    addToken(tokens[i]);
                    continue;
                }
                
                // CASE increases indent for WHEN clauses
                if (keyword === 'CASE') {
                    flushLine();
                    indentLevel++;
                    addToken(token);
                    continue;
                }
                
                // WHEN stays at current indent level
                if (keyword === 'WHEN') {
                    flushLine();
                    addToken(token);
                    continue;
                }
                
                // THEN increases indent
                if (keyword === 'THEN') {
                    addToken(token);
                    indentLevel++;
                    continue;
                }
                
                // ELSE and END decrease indent
                if (keyword === 'ELSE') {
                    indentLevel = Math.max(0, indentLevel - 1);
                    flushLine();
                    addToken(token);
                    continue;
                }
                
                if (keyword === 'END') {
                    indentLevel = Math.max(0, indentLevel - 1);
                    flushLine();
                    addToken(token);
                    continue;
                }
                
                // AND, OR start new lines at current level
                if (['AND', 'OR'].includes(keyword)) {
                    flushLine();
                    addToken(token);
                    continue;
                }
                
                // AS stays on same line
                if (keyword === 'AS') {
                    addToken(token);
                    continue;
                }
            }
            
            // Default: add token to current line
            addToken(token);
        }
        
        // Flush remaining tokens
        flushLine();
        
        // Remove trailing blank lines
        while (lines.length > 0 && lines[lines.length - 1].trim() === '') {
            lines.pop();
        }
        
        return lines.join('\n');
    }

    /**
     * Process SQL input and return formatted result
     * @param {string} input - SQL text
     * @param {Object} options - Formatting options
     * @returns {Object} Result with formatted SQL
     */
    function process(input, options = {}) {
        if (!input || !input.trim()) {
            return {
                success: false,
                result: '',
                error: 'Empty input'
            };
        }
        
        try {
            // Tokenize
            const tokens = tokenize(input);
            
            if (tokens.length === 0) {
                return {
                    success: false,
                    result: '',
                    error: 'No tokens found'
                };
            }
            
            // Format
            const formatted = formatTokens(tokens, options);
            
            return {
                success: true,
                result: formatted,
                tokenCount: tokens.length
            };
            
        } catch (error) {
            return {
                success: false,
                result: input, // Return original on error
                error: error.message
            };
        }
    }

    // Public API
    return {
        process,
        tokenize,
        formatTokens
    };
})();
