/**
 * CSV Viewer UI Initialization
 * 
 * Provides UI for viewing, filtering, and exporting CSV data.
 */

function initCsvViewer() {
    if (typeof CsvViewer === 'undefined') {
        console.error('CsvViewer not loaded');
        return;
    }
    
    const container = document.getElementById('tool-container');
    if (!container) return;
    
    // Update header
    const headerTitle = document.querySelector('.dts-header-title span');
    if (headerTitle) {
        headerTitle.textContent = 'CSV Viewer';
    }
    
    // Create CSV viewer UI
    const csvDiv = document.createElement('div');
    csvDiv.className = 'dtc-csv-viewer';
    csvDiv.innerHTML = `
        <div class="dtc-converter-tabs">
            <button class="dtc-tab-btn active" data-tab="input">Input</button>
            <button class="dtc-tab-btn" data-tab="table">Table</button>
        </div>
        
        <div class="dtc-converter-content">
            <!-- Input Tab -->
            <div class="dtc-tab-pane active" id="csv-input-pane">
                <!-- Options Row (on top) -->
                <div class="dtc-options-row">
                    <div class="dtc-option-group">
                        <label for="csv-delimiter">Delimiter:</label>
                        <select id="csv-delimiter">
                            <option value="auto" selected>Auto-detect</option>
                            <option value=",">Comma (,)</option>
                            <option value=";">Semicolon (;)</option>
                            <option value="&#9;">Tab</option>
                            <option value="|">Pipe (|)</option>
                            <option value="custom">Custom...</option>
                        </select>
                    </div>
                    <div class="dtc-option-group" id="csv-custom-delimiter-group" style="display: none;">
                        <label for="csv-custom-delimiter">Custom:</label>
                        <input type="text" id="csv-custom-delimiter" placeholder="e.g. // or ||" maxlength="10" style="width: 80px;">
                    </div>
                    <div class="dtc-option-group">
                        <label for="csv-header">Header:</label>
                        <select id="csv-header">
                            <option value="auto" selected>Auto-detect</option>
                            <option value="first_row">First row is header</option>
                            <option value="none">No header</option>
                        </select>
                    </div>
                    <button id="csv-parse-btn" class="dts-btn-primary">Parse & View</button>
                    <button id="csv-example-btn" class="dts-btn-secondary">Example</button>
                    <button id="csv-clear-btn" class="dts-btn-secondary">Clear</button>
                </div>
                
                <!-- Input area (fills remaining space) -->
                <div class="dtc-input-group flex-grow">
                    <label for="csv-input-area">CSV Data:</label>
                    <textarea id="csv-input-area" placeholder="Paste your CSV data here...&#10;Example:&#10;Name,Age,City&#10;John,30,NYC&#10;Jane,25,LA" wrap="off"></textarea>
                </div>
                
                <div id="csv-parse-result" class="dtc-result-panel" style="display: none;">
                    <div class="dtc-result-content" id="csv-parse-result-content"></div>
                </div>
                
                <div id="csv-parse-error" class="dtc-error-message" style="display: none;"></div>
            </div>
            
            <!-- Table Tab -->
            <div class="dtc-tab-pane" id="csv-table-pane">
                <!-- Search and Filters -->
                <div class="dtc-csv-controls">
                    <div class="dtc-search-box">
                        ${Icons.get('csvSearch')}
                        <input type="text" id="csv-search" placeholder="Search all columns..." autocomplete="off">
                    </div>
                    
                    <div class="dtc-csv-actions">
                        <button id="csv-clear-filters-btn" class="dts-btn-secondary" style="display: none;">Clear Filters</button>
                        <div class="dtc-option-group">
                            <label for="csv-page-size">Rows per page:</label>
                            <select id="csv-page-size">
                                <option value="25">25</option>
                                <option value="50">50</option>
                                <option value="100" selected>100</option>
                                <option value="250">250</option>
                            </select>
                        </div>
                        <button id="csv-export-btn" class="dts-btn-primary" disabled>
                            <span class="dts-btn-text">Export CSV</span>
                            <span class="dts-btn-loading" style="display: none;">⏳ Exporting...</span>
                        </button>
                    </div>
                </div>
                
                <!-- Column Filters -->
                <div id="csv-column-filters" class="dtc-column-filters" style="display: none;"></div>
                
                <!-- Table -->
                <div class="dtc-csv-table-container">
                    <table id="csv-table" class="dtc-data-table">
                        <thead id="csv-table-head"></thead>
                        <tbody id="csv-table-body"></tbody>
                    </table>
                    <!-- Pagination -->
                    <div class="dtc-csv-pagination">
                        <button id="csv-first-page" class="dts-btn-secondary" disabled>First</button>
                        <button id="csv-prev-page" class="dts-btn-secondary" disabled>Previous</button>
                        <span id="csv-page-info" class="dtc-page-info">Page 0 of 0</span>
                        <button id="csv-next-page" class="dts-btn-secondary" disabled>Next</button>
                        <button id="csv-last-page" class="dts-btn-secondary" disabled>Last</button>
                    </div>
                    
                    <!-- Row Info -->
                    <div id="csv-row-info" class="dtc-row-info">Showing 0 of 0 rows</div>
                </div>
                
                <div id="csv-table-error" class="dtc-error-message" style="display: none;"></div>
            </div>
        </div>
    `;
    
    container.appendChild(csvDiv);
    
    // State
    let parsedData = null;
    let filteredIndices = [];
    let sortedIndices = [];
    let currentPage = 0;
    let pageSize = 100;
    let sortConfig = { column: null, direction: 'asc' };
    let columnFilters = {};
    let globalSearch = '';
    let filterTimeouts = {};
    
    // Tab switching
    const tabBtns = csvDiv.querySelectorAll('.dtc-tab-btn');
    const tabPanes = csvDiv.querySelectorAll('.dtc-tab-pane');
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.dataset.tab;
            
            tabBtns.forEach(b => b.classList.remove('active'));
            tabPanes.forEach(p => p.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById(`csv-${tabId}-pane`).classList.add('active');
        });
    });
    
    // Custom delimiter toggle
    const csvCustomDelimiterGroup = document.getElementById('csv-custom-delimiter-group');
    const csvCustomDelimiter = document.getElementById('csv-custom-delimiter');
    const csvDelimiter = document.getElementById('csv-delimiter');
    
    csvDelimiter.addEventListener('change', () => {
        if (csvDelimiter.value === 'custom') {
            csvCustomDelimiterGroup.style.display = 'inline-flex';
            csvCustomDelimiter.focus();
        } else {
            csvCustomDelimiterGroup.style.display = 'none';
        }
    });
    
    // Parse CSV
    const csvInputArea = document.getElementById('csv-input-area');
    const csvHeader = document.getElementById('csv-header');
    const csvParseBtn = document.getElementById('csv-parse-btn');
    const csvParseResult = document.getElementById('csv-parse-result');
    const csvParseResultContent = document.getElementById('csv-parse-result-content');
    const csvParseError = document.getElementById('csv-parse-error');
    
    function doParse() {
        const input = csvInputArea.value.trim();
        let delimiter = csvDelimiter.value;
        
        // Use custom delimiter if selected
        if (delimiter === 'custom') {
            delimiter = csvCustomDelimiter.value;
            if (!delimiter) {
                csvParseError.textContent = 'Please enter a custom delimiter';
                csvParseError.style.display = 'block';
                csvParseResult.style.display = 'none';
                return;
            }
        }
        
        const headerMode = csvHeader.value;
        
        const result = CsvViewer.process({ input, delimiter, headerMode });
        
        if (result.success) {
            csvParseError.style.display = 'none';
            csvParseResult.style.display = 'block';
            parsedData = result.data;
            
            const stats = result.stats;
            csvParseResultContent.innerHTML = `
                <div class="dtc-result-row"><span class="dtc-label">Delimiter:</span> <span class="dtc-value">${stats.delimiter === '\t' ? 'Tab' : stats.delimiter || 'Auto'}</span></div>
                <div class="dtc-result-row"><span class="dtc-label">Delimiter Confidence:</span> <span class="dtc-value">${stats.delimiterConfidence}</span></div>
                <div class="dtc-result-row"><span class="dtc-label">Header Confidence:</span> <span class="dtc-value">${stats.headerConfidence}</span></div>
                <div class="dtc-result-row"><span class="dtc-label">Total Rows:</span> <span class="dtc-value">${result.stats.totalRows.toLocaleString()}</span></div>
                <div class="dtc-result-row"><span class="dtc-label">Columns:</span> <span class="dtc-value">${result.stats.columnCount}</span></div>
                ${result.error ? `<div class="dtc-result-row"><span class="dtc-label">Warning:</span> <span class="dtc-value" style="color: var(--color-warning);">${result.error}</span></div>` : ''}
            `;
            
            // Enable export button
            document.getElementById('csv-export-btn').disabled = false;
            
            // Switch to table tab
            document.querySelector('[data-tab="table"]').click();
            renderTable();
        } else {
            csvParseResult.style.display = 'none';
            csvParseError.textContent = result.error;
            csvParseError.style.display = 'block';
            parsedData = null;
            document.getElementById('csv-export-btn').disabled = true;
        }
    }
    
    csvParseBtn.addEventListener('click', doParse);
    
    // Example button - generate 100 rows x 25 columns dynamically
    document.getElementById('csv-example-btn').addEventListener('click', () => {
        const numRows = 100;
        const numCols = 25;
        const colTypes = ['string', 'number', 'boolean', 'date'];
        
        // Generate header
        let header = [];
        for (let c = 0; c < numCols; c++) {
            header.push(`Column_${c + 1}`);
        }
        let csvData = header.join(',') + '\n';
        
        // Generate 100 rows
        for (let r = 0; r < numRows; r++) {
            let row = [];
            for (let c = 0; c < numCols; c++) {
                const type = colTypes[c % colTypes.length];
                let value;
                
                switch (type) {
                    case 'string':
                        value = `Value_${r}_${c}`;
                        break;
                    case 'number':
                        value = 1000 + (r * 17 + c * 13) % 9000;
                        break;
                    case 'boolean':
                        value = (r + c) % 3 !== 0;
                        break;
                    case 'date':
                        const year = 2020 + (r % 5);
                        const month = String((r % 12) + 1).padStart(2, '0');
                        const day = String((c % 28) + 1).padStart(2, '0');
                        value = `${year}-${month}-${day}`;
                        break;
                }
                row.push(value);
            }
            csvData += row.join(',') + '\n';
        }
        
        csvInputArea.value = csvData;
        csvDelimiter.value = 'auto';
        csvHeader.value = 'auto';
        doParse();
    });
    
    // Clear button
    document.getElementById('csv-clear-btn').addEventListener('click', () => {
        csvInputArea.value = '';
        csvParseResult.style.display = 'none';
        csvParseError.style.display = 'none';
        parsedData = null;
        document.getElementById('csv-export-btn').disabled = true;
        csvInputArea.focus();
    });
    
    // Render table
    function renderTable() {
        if (!parsedData) return;
        
        const { headers, dataRows } = parsedData;
        
        // Apply filters
        filteredIndices = CsvViewer.filterRows(dataRows, headers, { globalSearch, columnFilters });
        
        // Apply sorting
        sortedIndices = CsvViewer.sortRows(filteredIndices, dataRows, sortConfig);
        
        // Apply pagination
        const pagination = CsvViewer.getPaginatedRows(sortedIndices, currentPage, pageSize);
        
        // Render table head
        const thead = document.getElementById('csv-table-head');
        thead.innerHTML = `
            <tr>
                ${headers.map((header, idx) => {
                    const isSorted = sortConfig.column === idx;
                    const sortIcon = isSorted ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '⇅';
                    const sortClass = isSorted ? `sorted ${sortConfig.direction}` : '';
                    return `
                    <th data-column="${idx}" class="${sortClass}" data-sort-col="${idx}">
                        <span class="dtc-th-text">${header}<span class="dtc-sort-icon">${sortIcon}</span></span>
                    </th>`;
                }).join('')}
            </tr>
            <tr class="dtc-filter-row">
                ${headers.map((header, idx) => `
                    <td>
                        <select class="dtc-filter-select" data-col="${idx}" aria-label="Filter ${header}">
                            <option value="">All</option>
                            <option value="contains">Contains</option>
                            <option value="startswith">Starts with</option>
                            <option value="exact">Exact</option>
                        </select>
                        <input type="text" class="dtc-filter-input" data-col="${idx}" placeholder="Filter..." aria-label="Filter value for ${header}">
                    </td>
                `).join('')}
            </tr>
        `;
        
        // Render table body
        const tbody = document.getElementById('csv-table-body');
        tbody.innerHTML = pagination.indices.map(rowIndex => `
            <tr>
                ${dataRows[rowIndex].map(cell => `<td>${escapeHtml(cell)}</td>`).join('')}
            </tr>
        `).join('');
        
        // Update pagination
        document.getElementById('csv-page-info').textContent = `Page ${pagination.currentPage + 1} of ${pagination.totalPages}`;
        document.getElementById('csv-first-page').disabled = pagination.currentPage === 0;
        document.getElementById('csv-prev-page').disabled = pagination.currentPage === 0;
        document.getElementById('csv-next-page').disabled = pagination.currentPage >= pagination.totalPages - 1;
        document.getElementById('csv-last-page').disabled = pagination.currentPage >= pagination.totalPages - 1;
        
        // Update row info
        document.getElementById('csv-row-info').textContent = `Showing ${pagination.displayedRows} of ${pagination.totalRows.toLocaleString()} rows${globalSearch || Object.values(columnFilters).some(f => f.active) ? ' (filtered)' : ''}`;
        
        // Restore filter values from state
        document.querySelectorAll('.filter-select').forEach(select => {
            const col = parseInt(select.dataset.col);
            if (columnFilters[col] && columnFilters[col].operator) {
                select.value = columnFilters[col].operator;
            }
        });
        
        document.querySelectorAll('.filter-input').forEach(input => {
            const col = parseInt(input.dataset.col);
            if (columnFilters[col]) {
                input.value = columnFilters[col].value || '';
            }
        });
        
        // Restore global search value
        if (searchInput) {
            searchInput.value = globalSearch || '';
        }
        
        // Setup event listeners for dynamic elements only
        setupTableEvents();
    }
    
    // Setup table event listeners (dynamic elements only - sort buttons and filters)
    function setupTableEvents() {
        // Sort headers (click on th)
        document.querySelectorAll('.dtc-data-table th[data-sort-col]').forEach(th => {
            th.addEventListener('click', (e) => {
                // Don't trigger if clicking on filter inputs
                if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
                
                const col = parseInt(th.dataset.sortCol);
                
                if (sortConfig.column === col) {
                    sortConfig.direction = sortConfig.direction === 'asc' ? 'desc' : 'asc';
                } else {
                    sortConfig.column = col;
                    sortConfig.direction = 'asc';
                }
                
                currentPage = 0;
                renderTable();
            });
        });
        
        // Filter selects
        document.querySelectorAll('.dtc-filter-select').forEach(select => {
            select.addEventListener('change', (e) => {
                const col = e.target.dataset.col;
                const operator = e.target.value;
                
                if (operator) {
                    if (!columnFilters[col]) {
                        columnFilters[col] = { active: false, operator: null, value: '' };
                    }
                    columnFilters[col].operator = operator;
                    columnFilters[col].active = true;
                    document.getElementById('csv-clear-filters-btn').style.display = 'inline-block';
                } else {
                    if (columnFilters[col]) {
                        columnFilters[col].active = false;
                        columnFilters[col].operator = null;
                    }
                    checkClearFiltersButton();
                }
                
                currentPage = 0;
                renderTable();
            });
        });
        
        // Filter inputs (with debouncing to prevent focus loss)
        document.querySelectorAll('.dtc-filter-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const col = e.target.dataset.col;
                const value = e.target.value;
                
                // Clear existing timeout
                if (filterTimeouts[col]) {
                    clearTimeout(filterTimeouts[col]);
                }
                
                // Debounce the filter update (500ms to allow typing)
                filterTimeouts[col] = setTimeout(() => {
                    if (!columnFilters[col]) {
                        columnFilters[col] = { active: true, operator: null, value: '' };
                    }
                    columnFilters[col].value = value;
                    columnFilters[col].active = true;
                    currentPage = 0;
                    renderTable();
                }, 500);
            });
        });
    }
    
    // Setup static event listeners (pagination, search, export) - only once
    // Pagination buttons
    document.getElementById('csv-first-page').addEventListener('click', () => {
        currentPage = 0;
        renderTable();
    });
    
    document.getElementById('csv-prev-page').addEventListener('click', () => {
        if (currentPage > 0) {
            currentPage--;
            renderTable();
        }
    });
    
    document.getElementById('csv-next-page').addEventListener('click', () => {
        const totalPages = Math.ceil(sortedIndices.length / pageSize);
        if (currentPage < totalPages - 1) {
            currentPage++;
            renderTable();
        }
    });
    
    document.getElementById('csv-last-page').addEventListener('click', () => {
        const totalPages = Math.ceil(sortedIndices.length / pageSize);
        currentPage = totalPages - 1;
        renderTable();
    });
    
    // Page size
    document.getElementById('csv-page-size').addEventListener('change', (e) => {
        pageSize = parseInt(e.target.value);
        currentPage = 0;
        renderTable();
    });
    
    // Global search
    const searchInput = document.getElementById('csv-search');
    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            globalSearch = e.target.value;
            currentPage = 0;
            renderTable();
        }, 500);
    });
    
    // Clear filters
    document.getElementById('csv-clear-filters-btn').addEventListener('click', () => {
        globalSearch = '';
        columnFilters = {};
        searchInput.value = '';
        
        document.querySelectorAll('.filter-select').forEach(select => {
            select.value = '';
        });
        
        document.querySelectorAll('.filter-input').forEach(input => {
            input.value = '';
        });
        
        checkClearFiltersButton();
        currentPage = 0;
        renderTable();
    });
    
    // Prevent multiple exports
    let isExporting = false;
    
    // Export
    document.getElementById('csv-export-btn').addEventListener('click', async () => {
        if (!parsedData) return;
        if (isExporting) return; // Prevent multiple clicks
        
        isExporting = true;
        const exportBtn = document.getElementById('csv-export-btn');
        const btnText = exportBtn.querySelector('.btn-text');
        const btnLoading = exportBtn.querySelector('.btn-loading');
        
        try {
            // Show loading state
            exportBtn.disabled = true;
            btnText.style.display = 'none';
            btnLoading.style.display = 'inline';
            
            // Use setTimeout to allow UI to update and simulate async processing
            await new Promise(resolve => setTimeout(resolve, 100));
            
            const { headers, dataRows } = parsedData;
            const delimiter = csvDelimiter.value === 'auto' ? ',' : csvDelimiter.value;
            
            // Export filtered/sorted rows
            const exportRows = sortedIndices.map(idx => dataRows[idx]);
            const csvText = CsvViewer.exportToCSV(exportRows, headers, delimiter, true);
            
            downloadFile('export.csv', csvText);
        } finally {
            // Always reset button state
            exportBtn.disabled = false;
            btnText.style.display = 'inline';
            btnLoading.style.display = 'none';
            isExporting = false;
        }
    });
    
    // Check if clear filters button should be shown
    function checkClearFiltersButton() {
        const hasFilters = globalSearch || Object.values(columnFilters).some(f => f.active);
        document.getElementById('csv-clear-filters-btn').style.display = hasFilters ? 'inline-block' : 'none';
    }
    
    // Escape HTML
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    // Download file
    function downloadFile(filename, content) {
        const blob = new Blob([content], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    }
}
