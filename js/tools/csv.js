/**
 * CSV Parser and Viewer
 * 
 * RFC 4180 compliant CSV parser with state machine
 * Supports: quoted fields, delimiters, multiline fields, BOM
 * Features: delimiter detection, header detection, filtering, sorting, pagination
 */

const CsvViewer = (() => {
    
    /**
     * Delimiter options
     */
    const DELIMITERS = {
        AUTO: 'auto',
        COMMA: ',',
        SEMICOLON: ';',
        TAB: '\t',
        PIPE: '|'
    };

    /**
     * Header modes
     */
    const HEADER_MODE = {
        AUTO: 'auto',
        FIRST_ROW: 'first_row',
        NONE: 'none'
    };

    /**
     * Check if delimiter matches at current position
     * @param {string} text - Text to check
     * @param {string} delimiter - Delimiter string (can be multi-character)
     * @param {number} pos - Current position
     * @returns {object} { matched: boolean, length: number }
     */
    function matchesDelimiter(text, delimiter, pos) {
        if (delimiter.length === 1) {
            return { matched: text[pos] === delimiter, length: 1 };
        }
        
        // Multi-character delimiter check
        if (pos + delimiter.length <= text.length) {
            const substring = text.substring(pos, pos + delimiter.length);
            return { matched: substring === delimiter, length: delimiter.length };
        }
        return { matched: false, length: 0 };
    }
    
    /**
     * Parse CSV text using state machine
     * @param {string} text - Raw CSV text
     * @param {string} delimiter - Delimiter string (can be multi-character)
     * @returns {object} { success, rows, error, stats }
     */
    function parseCSV(text, delimiter = DELIMITERS.COMMA) {
        const rows = [];
        let currentRow = [];
        let currentField = '';
        let inQuotes = false;
        let i = 0;
        const len = text.length;
        
        // Remove BOM if present
        if (text.charCodeAt(0) === 0xFEFF) {
            i = 1;
        }
        
        while (i < len) {
            const char = text[i];
            
            if (inQuotes) {
                if (char === '"') {
                    // Check for escaped quote
                    if (i + 1 < len && text[i + 1] === '"') {
                        currentField += '"';
                        i += 2;
                        continue;
                    } else {
                        // End of quoted field
                        inQuotes = false;
                        i++;
                        continue;
                    }
                } else {
                    currentField += char;
                    i++;
                    continue;
                }
            } else {
                if (char === '"') {
                    // Start of quoted field
                    inQuotes = true;
                    i++;
                    continue;
                } else {
                    // Check for delimiter (supports multi-character)
                    const delimMatch = matchesDelimiter(text, delimiter, i);
                    if (delimMatch.matched) {
                        // End of field
                        currentRow.push(currentField);
                        currentField = '';
                        i += delimMatch.length;
                        continue;
                    }
                    
                    // Check for line endings
                    if (char === '\r') {
                        // Handle CRLF
                        if (i + 1 < len && text[i + 1] === '\n') {
                            i += 2;
                        } else {
                            i++;
                        }
                        currentRow.push(currentField);
                        currentField = '';
                        rows.push(currentRow);
                        currentRow = [];
                        continue;
                    } else if (char === '\n') {
                        // End of row
                        i++;
                        currentRow.push(currentField);
                        currentField = '';
                        rows.push(currentRow);
                        currentRow = [];
                        continue;
                    } else {
                        currentField += char;
                        i++;
                        continue;
                    }
                }
            }
        }
        
        // Add last field and row
        if (currentField || currentRow.length > 0) {
            currentRow.push(currentField);
            rows.push(currentRow);
        }
        
        // Remove empty last row if file ended with newline
        if (rows.length > 0 && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') {
            rows.pop();
        }
        
        // Validate rows
        if (rows.length === 0) {
            return { success: false, rows: [], error: 'No data found', stats: {} };
        }
        
        const firstRowLength = rows[0].length;
        const inconsistentRows = rows.filter((row, idx) => row.length !== firstRowLength && idx > 0);
        
        const stats = {
            totalRows: rows.length,
            columnCount: firstRowLength,
            inconsistentRows: inconsistentRows.length
        };
        
        return { 
            success: true, 
            rows, 
            error: inconsistentRows.length > 0 ? `${inconsistentRows.length} rows have inconsistent field counts` : null,
            stats 
        };
    }

    /**
     * Detect delimiter from first two logical records
     * @param {string} text - Raw CSV text
     * @returns {object} { delimiter, confidence, scores }
     */
    function detectDelimiter(text) {
        const candidates = [
            { char: DELIMITERS.COMMA, name: 'comma' },
            { char: DELIMITERS.SEMICOLON, name: 'semicolon' },
            { char: DELIMITERS.TAB, name: 'tab' },
            { char: DELIMITERS.PIPE, name: 'pipe' }
        ];
        
        const scores = {};
        
        candidates.forEach(candidate => {
            const result = parseCSV(text, candidate.char);
            if (result.success && result.rows.length >= 2) {
                const firstRowLen = result.rows[0].length;
                const secondRowLen = result.rows[1].length;
                
                // Score based on consistent field counts and reasonable number of fields
                if (firstRowLen === secondRowLen && firstRowLen > 1) {
                    scores[candidate.char] = {
                        score: firstRowLen * 2, // Higher field count = higher confidence
                        fieldCount: firstRowLen,
                        name: candidate.name
                    };
                } else {
                    scores[candidate.char] = { score: 0, fieldCount: 0, name: candidate.name };
                }
            } else {
                scores[candidate.char] = { score: 0, fieldCount: 0, name: candidate.name };
            }
        });
        
        // Find best delimiter
        let bestDelimiter = DELIMITERS.COMMA;
        let bestScore = 0;
        
        Object.values(scores).forEach(score => {
            if (score.score > bestScore) {
                bestScore = score.score;
                bestDelimiter = score.char;
            }
        });
        
        // Check if detection is ambiguous (multiple delimiters with similar scores)
        const highScores = Object.values(scores).filter(s => s.score > 0 && s.score >= bestScore * 0.8);
        const isAmbiguous = highScores.length > 1;
        
        return {
            delimiter: bestDelimiter,
            confidence: isAmbiguous ? 'low' : 'high',
            isAmbiguous,
            scores
        };
    }

    /**
     * Detect if first row is header
     * @param {Array} rows - Parsed rows
     * @returns {object} { isHeader, confidence }
     */
    function detectHeader(rows) {
        if (rows.length < 2) {
            return { isHeader: true, confidence: 'low', reason: 'only one row' };
        }
        
        const firstRow = rows[0];
        const secondRow = rows[1];
        
        // Check if first row has more text-like content
        const firstRowTexty = firstRow.filter(cell => {
            const trimmed = cell.trim();
            // Not a number, contains letters, reasonable length
            return trimmed.length > 0 && 
                   trimmed.length < 50 &&
                   !/^\d+(\.\d+)?$/.test(trimmed) &&
                   /[a-zA-Z]/.test(trimmed);
        }).length;
        
        const secondRowTexty = secondRow.filter(cell => {
            const trimmed = cell.trim();
            return trimmed.length > 0 && 
                   trimmed.length < 50 &&
                   !/^\d+(\.\d+)?$/.test(trimmed) &&
                   /[a-zA-Z]/.test(trimmed);
        }).length;
        
        // Check for unique values in first row
        const uniqueFirstRow = new Set(firstRow.map(c => c.toLowerCase().trim())).size;
        
        // Heuristic: first row is likely header if:
        // - More text-like cells than second row
        // - High uniqueness in first row
        const isHeader = firstRowTexty >= secondRowTexty && uniqueFirstRow > firstRow.length * 0.5;
        const confidence = (firstRowTexty > secondRowTexty * 1.5) ? 'high' : 'medium';
        
        return { isHeader, confidence };
    }

    /**
     * Generate column names if no header
     * @param {number} count - Number of columns
     * @returns {Array} Column names
     */
    function generateColumnNames(count) {
        return Array.from({ length: count }, (_, i) => `Column ${i + 1}`);
    }

    /**
     * Filter rows based on search and column filters
     * @param {Array} rows - Data rows (excluding header)
     * @param {Array} headers - Column headers
     * @param {object} filters - Filter configuration
     * @returns {Array} Filtered row indices
     */
    function filterRows(rows, headers, filters) {
        const { globalSearch, columnFilters } = filters;
        
        return rows.reduce((indices, row, rowIndex) => {
            // Global search
            if (globalSearch && globalSearch.trim()) {
                const searchLower = globalSearch.toLowerCase();
                const matchesGlobal = row.some(cell => 
                    cell.toLowerCase().includes(searchLower)
                );
                if (!matchesGlobal) {
                    return indices;
                }
            }
            
            // Column filters
            if (columnFilters && Object.keys(columnFilters).length > 0) {
                const matchesAllFilters = Object.entries(columnFilters).every(([colIndex, filter]) => {
                    if (!filter.active) return true;
                    
                    const cellValue = row[parseInt(colIndex)];
                    if (cellValue === undefined) return false;
                    
                    const cellLower = cellValue.toLowerCase();
                    const filterValue = filter.value.toLowerCase();
                    const numericCell = parseFloat(cellValue);
                    const numericFilter = parseFloat(filter.value);
                    
                    switch (filter.operator) {
                        case 'contains':
                            return cellLower.includes(filterValue);
                        case 'startswith':
                            return cellLower.startsWith(filterValue);
                        case 'exact':
                            return cellLower === filterValue;
                        case '=':
                            return numericCell === numericFilter;
                        case '<':
                            return numericCell < numericFilter;
                        case '>':
                            return numericCell > numericFilter;
                        case '<=':
                            return numericCell <= numericFilter;
                        case '>=':
                            return numericCell >= numericFilter;
                        default:
                            return true;
                    }
                });
                
                if (!matchesAllFilters) {
                    return indices;
                }
            }
            
            indices.push(rowIndex);
            return indices;
        }, []);
    }

    /**
     * Sort rows based on sort configuration
     * @param {Array} rowIndices - Indices of rows to sort
     * @param {Array} rows - All data rows
     * @param {object} sortConfig - Sort configuration
     * @returns {Array} Sorted row indices
     */
    function sortRows(rowIndices, rows, sortConfig) {
        if (!sortConfig || sortConfig.column === null) {
            return rowIndices;
        }
        
        const { column, direction } = sortConfig;
        const colIndex = parseInt(column);
        
        // Check if column is numeric
        const sampleValues = rowIndices.slice(0, 10).map(i => rows[i][colIndex]);
        const isNumeric = sampleValues.every(v => !isNaN(parseFloat(v)) && v.trim() !== '');
        
        const sortedIndices = [...rowIndices].sort((a, b) => {
            const valA = rows[a][colIndex] || '';
            const valB = rows[b][colIndex] || '';
            
            if (isNumeric) {
                const numA = parseFloat(valA) || 0;
                const numB = parseFloat(valB) || 0;
                return direction === 'asc' ? numA - numB : numB - numA;
            } else {
                const cmp = valA.localeCompare(valB);
                return direction === 'asc' ? cmp : -cmp;
            }
        });
        
        return sortedIndices;
    }

    /**
     * Get paginated rows
     * @param {Array} rowIndices - Sorted and filtered row indices
     * @param {number} page - Current page (0-indexed)
     * @param {number} pageSize - Rows per page
     * @returns {object} { indices, totalPages, currentPage }
     */
    function getPaginatedRows(rowIndices, page, pageSize) {
        const totalPages = Math.ceil(rowIndices.length / pageSize);
        const currentPage = Math.max(0, Math.min(page, totalPages - 1));
        const start = currentPage * pageSize;
        const end = start + pageSize;
        const indices = rowIndices.slice(start, end);
        
        return {
            indices,
            totalPages,
            currentPage,
            totalRows: rowIndices.length,
            displayedRows: indices.length
        };
    }

    /**
     * Export rows to CSV
     * @param {Array} rows - Rows to export
     * @param {Array} headers - Column headers
     * @param {string} delimiter - Delimiter character
     * @param {boolean} includeHeaders - Include header row
     * @returns {string} CSV text
     */
    function exportToCSV(rows, headers, delimiter = DELIMITERS.COMMA, includeHeaders = true) {
        const escapeField = (field) => {
            const str = String(field);
            if (str.includes(delimiter) || str.includes('"') || str.includes('\n') || str.includes('\r')) {
                return '"' + str.replace(/"/g, '""') + '"';
            }
            return str;
        };
        
        const lines = [];
        
        if (includeHeaders && headers && headers.length > 0) {
            lines.push(headers.map(escapeField).join(delimiter));
        }
        
        rows.forEach(row => {
            lines.push(row.map(escapeField).join(delimiter));
        });
        
        return lines.join('\n');
    }

    /**
     * Process CSV data
     * @param {object} params - Processing parameters
     * @returns {object} Processing results
     */
    function process(params) {
        const { input, delimiter = DELIMITERS.AUTO, headerMode = HEADER_MODE.AUTO } = params;
        
        if (!input || !input.trim()) {
            return {
                success: false,
                error: 'No input provided',
                data: null
            };
        }
        
        // Detect delimiter if auto
        let actualDelimiter = delimiter;
        let delimiterConfidence = 'high';
        
        if (delimiter === DELIMITERS.AUTO) {
            const detection = detectDelimiter(input);
            actualDelimiter = detection.delimiter;
            delimiterConfidence = detection.confidence;
        }
        
        // Parse CSV
        const parseResult = parseCSV(input, actualDelimiter);
        
        if (!parseResult.success) {
            return {
                success: false,
                error: parseResult.error,
                data: null
            };
        }
        
        const rows = parseResult.rows;
        
        if (rows.length === 0) {
            return {
                success: false,
                error: 'No data found',
                data: null
            };
        }
        
        // Detect header if auto
        let headers = [];
        let dataRows = rows;
        let headerConfidence = 'high';
        
        if (headerMode === HEADER_MODE.AUTO) {
            const detection = detectHeader(rows);
            if (detection.isHeader) {
                headers = rows[0];
                dataRows = rows.slice(1);
                headerConfidence = detection.confidence;
            } else {
                headers = generateColumnNames(rows[0].length);
                headerConfidence = 'none';
            }
        } else if (headerMode === HEADER_MODE.FIRST_ROW) {
            headers = rows[0];
            dataRows = rows.slice(1);
            headerConfidence = 'explicit';
        } else {
            headers = generateColumnNames(rows[0].length);
            headerConfidence = 'none';
        }
        
        return {
            success: true,
            error: parseResult.error,
            data: {
                headers,
                dataRows,
                totalRows: dataRows.length,
                columnCount: headers.length
            },
            stats: {
                delimiter: actualDelimiter,
                delimiterConfidence,
                headerConfidence,
                ...parseResult.stats
            }
        };
    }

    // Public API
    return {
        DELIMITERS,
        HEADER_MODE,
        parseCSV,
        detectDelimiter,
        detectHeader,
        filterRows,
        sortRows,
        getPaginatedRows,
        exportToCSV,
        process
    };
})();
