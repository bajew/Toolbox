/**
 * Developer Toolbox - Main Application Entry Point
 * 
 * A modular collection of developer utilities hosted as a static GitHub Pages PWA.
 */

/**
 * Initialize theme from localStorage or system preference
 */
function initTheme() {
    const savedTheme = localStorage.getItem('theme');
    
    if (savedTheme) {
        document.documentElement.setAttribute('data-theme', savedTheme);
        updateThemeButton(savedTheme);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.setAttribute('data-theme', 'dark');
        updateThemeButton('dark');
    } else {
        updateThemeButton('light');
    }
}

/**
 * Update theme button state
 */
function updateThemeButton(theme) {
    const button = document.getElementById('theme-toggle');
    if (button) {
        button.setAttribute('data-theme', theme);
        button.setAttribute('aria-pressed', theme === 'dark');
        const themeText = button.querySelector('#theme-text');
        if (themeText) {
            themeText.textContent = theme === 'dark' ? 'Light' : 'Dark';
        }
    }
}

/**
 * Toggle theme between light and dark
 */
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeButton(newTheme);
}

/**
 * Initialize navigation components
 */
function initNavigation() {
    // Theme toggle
    const themeButton = document.getElementById('theme-toggle');
    if (themeButton) {
        themeButton.addEventListener('click', toggleTheme);
    }
    
    // Search functionality
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('input', handleSearch);
    }
}

/**
 * Handle search input
 */
function handleSearch(e) {
    const query = e.target.value.toLowerCase().trim();
    const toolCards = document.querySelectorAll('.tool-card');
    
    toolCards.forEach(card => {
        const name = card.querySelector('.tool-name')?.textContent.toLowerCase() || '';
        const description = card.querySelector('.tool-description')?.textContent.toLowerCase() || '';
        
        if (query === '' || name.includes(query) || description.includes(query)) {
            card.style.display = '';
        } else {
            card.style.display = 'none';
        }
    });
}

/**
 * Unified Formatter Base
 * 
 * Provides common UI logic for all formatters (JSON, XML, SQL, etc.)
 * Each formatter only needs to provide a process() function and configuration
 */
const FormatterBase = (() => {
    
    /**
     * Common UI template for all formatters
     */
    function getTemplate(prefix, hasMode, modeOptions, hasUppercase) {
        return `
        <div class="${prefix}-formatter">
            <div class="tool-controls">
                ${hasMode ? `
                <div class="control-group">
                    <label for="${prefix}-mode">Mode:</label>
                    <select id="${prefix}-mode">${modeOptions}</select>
                    <button id="${prefix}-info" class="btn-secondary" title="Mode Information" style="margin-left:8px;">
                        <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/></svg>
                        Info
                    </button>
                </div>
                ` : ''}
                <div class="control-group">
                    <label for="${prefix}-indent">Indent:</label>
                    <select id="${prefix}-indent">
                        <option value="2">2 spaces</option>
                        <option value="4" ${prefix === 'xml' || prefix === 'sql' ? 'selected' : ''}>4 spaces</option>
                    </select>
                </div>
                ${hasUppercase ? `
                <div class="control-group">
                    <label for="${prefix}-uppercase">Keywords:</label>
                    <select id="${prefix}-uppercase">
                        <option value="upper">UPPER</option>
                        <option value="lower">lower</option>
                        <option value="auto" selected>Auto</option>
                    </select>
                </div>
                ` : ''}
                <button id="${prefix}-example" class="btn-secondary" title="Load Example">
                    <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>
                    Example
                </button>
                <button id="${prefix}-format" class="btn-primary" title="Format (Ctrl+Enter)">
                    <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
                    Format
                </button>
                <button id="${prefix}-undo" class="btn-secondary" title="Undo (Ctrl+Z)" disabled>
                    <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
                    Undo
                </button>
                <button id="${prefix}-copy" class="btn-secondary" title="Copy to clipboard">
                    <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
                    Copy
                </button>
                <button id="${prefix}-clear" class="btn-secondary" title="Clear all">
                    <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                    Clear
                </button>
            </div>
            
            <div class="editor-panel">
                <div class="panel-header">
                    <label id="${prefix}-editor-label">Input</label>
                    <span class="panel-info" id="${prefix}-editor-info">${prefix === 'json' ? 'Paste JSON or log text' : prefix === 'xml' ? 'Paste XML or log text' : 'Paste code to format'}</span>
                </div>
                <textarea 
                    id="${prefix}-editor-textarea" 
                    class="editor-input" 
                    placeholder="Paste your ${prefix.toUpperCase()} here..." 
                    spellcheck="false"
                ></textarea>
            </div>
            
            <div id="${prefix}-loading" class="loading-overlay" style="display:none;">
                <div class="spinner"></div>
                <p>Processing...</p>
                <button id="${prefix}-cancel" class="btn-secondary">Cancel</button>
            </div>
            
            ${hasMode ? `
            <div id="${prefix}-info-modal" class="modal" style="display:none;">
                <div class="modal-backdrop"></div>
                <div class="modal-dialog">
                    <div class="modal-header">
                        <h3 class="modal-title">Mode Information</h3>
                        <button class="modal-close" id="${prefix}-info-close" title="Close">
                            <svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                        </button>
                    </div>
                    <div class="modal-body">
                        <div class="modal-content">
                            <p></p>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button id="${prefix}-info-ok" class="btn-primary">Got it!</button>
                    </div>
                </div>
            </div>
            ` : ''}
        </div>
        `;
    }
    
    /**
     * Create a formatter UI instance
     */
    function createFormatter(config) {
        const {
            prefix,
            formatterName,
            processFn,
            optionsConfig,
            resultHandler,
            example,
            infoContent,
            hasMode = false,
            modeOptions = '',
            hasUppercase = false
        } = config;
        
        const container = document.getElementById('tool-container');
        if (!container) return;
        
        // Update header with tool name
        const headerTitle = document.querySelector('.header-title span');
        if (headerTitle) {
            headerTitle.textContent = formatterName;
        }
        
        // Render template
        container.innerHTML = getTemplate(prefix, hasMode, modeOptions, hasUppercase);
        
        // Get UI elements
        const formatBtn = document.getElementById(`${prefix}-format`);
        const undoBtn = document.getElementById(`${prefix}-undo`);
        const copyBtn = document.getElementById(`${prefix}-copy`);
        const clearBtn = document.getElementById(`${prefix}-clear`);
        const cancelBtn = document.getElementById(`${prefix}-cancel`);
        const exampleBtn = document.getElementById(`${prefix}-example`);
        const editor = document.getElementById(`${prefix}-editor-textarea`);
        const editorLabel = document.getElementById(`${prefix}-editor-label`);
        const editorInfo = document.getElementById(`${prefix}-editor-info`);
        const loadingOverlay = document.getElementById(`${prefix}-loading`);
        
        // State
        let originalText = '';
        let isOutputMode = false;
        let isProcessing = false;
        let cancelToken = null;
        
        // Show/Hide loading overlay
        function showLoading(show) {
            loadingOverlay.style.display = show ? 'flex' : 'none';
            editor.disabled = show;
            formatBtn.disabled = show;
        }
        
        // Switch to output mode (keep editable)
        function switchToOutput() {
            isOutputMode = true;
            editorLabel.textContent = 'Output';
            editor.classList.remove('editor-input');
            editor.classList.add('editor-output');
            undoBtn.disabled = false;
        }
        
        // Switch back to input mode
        function switchToInput() {
            isOutputMode = false;
            editorLabel.textContent = 'Input';
            editor.classList.remove('editor-output');
            editor.classList.add('editor-input');
            undoBtn.disabled = true;
            editor.focus();
        }
        
        // Background processing with cancellation (for large files)
        function processInBackground(inputText, options) {
            return new Promise((resolve, reject) => {
                cancelToken = {};
                
                const timeoutId = setTimeout(() => {
                    if (!cancelToken.aborted) {
                        const result = processFn(inputText, options);
                        resolve(result);
                    }
                }, 100);
                
                cancelToken.cancel = () => {
                    clearTimeout(timeoutId);
                    cancelToken.aborted = true;
                    reject(new Error('Processing cancelled'));
                };
            });
        }
        
        // Process with large file handling
        async function processWithLargeFileHandling(inputText, options) {
            const LARGE_FILE_THRESHOLD = 100 * 1024; // 100KB
            
            if (inputText.length > LARGE_FILE_THRESHOLD) {
                return await processInBackground(inputText, options);
            }
            
            return processFn(inputText, options);
        }
        
        // Format function
        async function doFormat() {
            const inputText = editor.value;
            if (!inputText.trim()) {
                editorInfo.textContent = 'No input';
                return;
            }
            
            isProcessing = true;
            showLoading(true);
            
            try {
                const options = optionsConfig();
                const result = await processWithLargeFileHandling(inputText, options);
                
                if (cancelToken && cancelToken.aborted) {
                    return;
                }
                
                originalText = inputText;
                resultHandler(result, editor, editorInfo);
                switchToOutput();
            } catch (error) {
                if (error.message !== 'Processing cancelled') {
                    console.error('Format error:', error);
                    editorInfo.textContent = 'Error during processing';
                }
            } finally {
                isProcessing = false;
                showLoading(false);
                cancelToken = null;
            }
        }
        
        // Undo function
        function doUndo() {
            if (originalText) {
                editor.value = originalText;
                editorInfo.textContent = `${originalText.length} characters`;
                switchToInput();
            }
        }
        
        // Copy function
        async function doCopy() {
            const text = editor.value;
            if (!text) return;
            
            try {
                await navigator.clipboard.writeText(text);
                const originalText = copyBtn.innerHTML;
                copyBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg> Copied!';
                setTimeout(() => {
                    copyBtn.innerHTML = originalText;
                }, 2000);
            } catch (err) {
                editor.select();
                document.execCommand('copy');
            }
        }
        
        // Clear function
        function doClear() {
            editor.value = '';
            originalText = '';
            editorInfo.textContent = prefix === 'json' ? 'Paste JSON or log text' : prefix === 'xml' ? 'Paste XML or log text' : 'Paste code to format';
            switchToInput();
        }
        
        // Cancel function
        function doCancel() {
            if (cancelToken && cancelToken.cancel) {
                cancelToken.cancel();
            }
        }
        
        // Load example function
        function doLoadExample() {
            editor.value = example;
            originalText = example;
            editorInfo.textContent = 'Example loaded - ready to format';
            switchToInput();
            editor.focus();
        }
        
        // Setup info modal
        if (hasMode && infoContent) {
            const infoBtn = document.getElementById(`${prefix}-info`);
            const infoModal = document.getElementById(`${prefix}-info-modal`);
            const infoContentEl = infoModal.querySelector('.modal-content p');
            const infoCloseBtn = document.getElementById(`${prefix}-info-close`);
            const infoBackdrop = infoModal.querySelector('.modal-backdrop');
            const infoOkBtn = document.getElementById(`${prefix}-info-ok`);
            
            if (infoContentEl) infoContentEl.innerHTML = infoContent;
            
            const openModal = () => { infoModal.style.display = 'flex'; };
            const closeModal = () => { infoModal.style.display = 'none'; };
            
            if (infoBtn) infoBtn.addEventListener('click', openModal);
            if (infoCloseBtn) infoCloseBtn.addEventListener('click', closeModal);
            if (infoOkBtn) infoOkBtn.addEventListener('click', closeModal);
            if (infoBackdrop) infoBackdrop.addEventListener('click', closeModal);
            
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && infoModal.style.display === 'flex') {
                    closeModal();
                }
            });
        }
        
        // Attach event listeners
        if (formatBtn) formatBtn.addEventListener('click', doFormat);
        if (undoBtn) undoBtn.addEventListener('click', doUndo);
        if (copyBtn) copyBtn.addEventListener('click', doCopy);
        if (clearBtn) clearBtn.addEventListener('click', doClear);
        if (cancelBtn) cancelBtn.addEventListener('click', doCancel);
        if (exampleBtn) exampleBtn.addEventListener('click', doLoadExample);
        
        // Keyboard shortcuts
        if (editor) {
            editor.addEventListener('keydown', (e) => {
                if (e.ctrlKey && e.key === 'Enter') {
                    e.preventDefault();
                    if (!isOutputMode) doFormat();
                } else if (e.ctrlKey && e.key === 'z') {
                    e.preventDefault();
                    if (isOutputMode) doUndo();
                }
            });
        }
        
        // Auto-focus editor
        if (editor) editor.focus();
    }
    
    return { createFormatter };
})();

/**
 * Initialize JSON Formatter
 */
function initJsonFormatter() {
    if (typeof JsonFormatter === 'undefined') return;
    
    FormatterBase.createFormatter({
        prefix: 'json',
        formatterName: 'JSON Formatter',
        processFn: JsonFormatter.process,
        hasMode: true,
        modeOptions: '<option value="extract">Extract</option><option value="format_in_place" selected>Format In Place</option>',
        optionsConfig: () => ({
            mode: document.getElementById('json-mode').value,
            indentSize: parseInt(document.getElementById('json-indent').value)
        }),
        resultHandler: (result, editor, editorInfo) => {
            if (result.mode === 'extract') {
                if (result.results && result.results.length > 0) {
                    editor.value = result.results.map(r => r.json).join('\n\n');
                    editorInfo.textContent = `${result.count} payload(s) found`;
                } else {
                    editor.value = 'No valid JSON found';
                    editorInfo.textContent = 'No JSON detected';
                }
            } else {
                editor.value = result.result || result.formatted || '';
                editorInfo.textContent = result.mode === 'format_in_place' ? 'Formatted in place' : 'Formatted';
            }
        },
        example: `12:30:15 INFO Request received
12:30:15 DEBUG Payload: {"id":123,"data":{"name":"Test","values":[1,2,3]},"active":true}
12:30:16 INFO Processing started
12:30:16 DEBUG Nested: {"outer":{"inner":{"deep":"value"}}}
12:30:17 INFO Request completed
12:30:17 DEBUG Result: {"status":"ok","count":42}`,
        infoContent: `<strong>Extract:</strong> Finds all JSON objects in text<br>
                      <strong>Format In Place:</strong> Format JSON within surrounding text (default)`
    });
}

/**
 * Initialize XML Formatter
 */
function initXmlFormatter() {
    if (typeof XmlFormatter === 'undefined') return;
    
    FormatterBase.createFormatter({
        prefix: 'xml',
        formatterName: 'XML Formatter',
        processFn: XmlFormatter.process,
        hasMode: true,
        modeOptions: '<option value="extract">Extract</option><option value="format_in_place" selected>Format In Place</option>',
        optionsConfig: () => ({
            mode: document.getElementById('xml-mode').value,
            indentSize: parseInt(document.getElementById('xml-indent').value)
        }),
        resultHandler: (result, editor, editorInfo) => {
            if (result.mode === 'extract') {
                if (result.results && result.results.length > 0) {
                    editor.value = result.results.map(r => r.xml).join('\n\n');
                    editorInfo.textContent = `${result.count} fragment(s) found`;
                } else {
                    editor.value = 'No valid XML found';
                    editorInfo.textContent = 'No XML detected';
                }
            } else {
                editor.value = result.result || '';
                editorInfo.textContent = result.mode === 'format_in_place' ? 'Formatted in place' : 'Formatted';
            }
        },
        example: `<?xml version="1.0"?><root><item id="1"><name>Test</name><values><val>1</val><val>2</val></values></item><item id="2"><name>Example</name><values><val>3</val><val>4</val></values></item></root>`,
        infoContent: `<strong>Extract:</strong> Finds all XML fragments in text<br>
                      <strong>Format In Place:</strong> Format XML within surrounding text (default)`
    });
}

/**
 * Initialize SQL Formatter
 */
function initSqlFormatter() {
    if (typeof SqlFormatter === 'undefined') return;
    
    FormatterBase.createFormatter({
        prefix: 'sql',
        formatterName: 'SQL Formatter',
        processFn: SqlFormatter.process,
        hasUppercase: true,
        optionsConfig: () => ({
            indentSize: parseInt(document.getElementById('sql-indent').value),
            uppercaseKeywords: document.getElementById('sql-uppercase').value === 'upper'
        }),
        resultHandler: (result, editor, editorInfo) => {
            if (result.success) {
                editor.value = result.result;
                editorInfo.textContent = `${result.tokenCount || 0} tokens formatted`;
            } else {
                editor.value = result.result || '';
                editorInfo.textContent = 'Formatted (with issues)';
            }
        },
        example: `SELECT e.FirstName + ' ' + e.LastName AS FullName, d.DepartmentName, e.Salary, CASE WHEN e.Salary > 50000 THEN 'High' WHEN e.Salary > 30000 THEN 'Medium' ELSE 'Low' END AS SalaryLevel FROM Employees e INNER JOIN Departments d ON e.DepartmentID = d.DepartmentID WHERE e.Salary > 25000 ORDER BY e.Salary DESC`,
        infoContent: ''
    });
}

/**
 * Initialize Timestamp Converter
 */
function initTimestampConverter() {
    if (typeof TimestampConverter === 'undefined') return;
    
    const container = document.getElementById('tool-container');
    if (!container) return;
    
    // Create converter UI
    const converterDiv = document.createElement('div');
    converterDiv.className = 'timestamp-converter';
    converterDiv.innerHTML = `
        <div class="converter-tabs">
            <button class="tab-btn active" data-tab="timestamp-to-date">Timestamp to Date</button>
            <button class="tab-btn" data-tab="date-to-timestamp">Date to Timestamp</button>
        </div>
        
        <div class="converter-content">
            <!-- Timestamp to Date Tab -->
            <div class="tab-pane active" id="timestamp-to-date">
                <div class="input-group">
                    <label for="ts-input">UNIX Timestamp:</label>
                    <input type="text" id="ts-input" placeholder="Enter timestamp (e.g., 1703088000)" autocomplete="off">
                </div>
                
                <div class="options-row">
                    <div class="option-group">
                        <label for="ts-unit">Unit:</label>
                        <select id="ts-unit">
                            <option value="auto" selected>Auto-detect</option>
                            <option value="seconds">Seconds</option>
                            <option value="milliseconds">Milliseconds</option>
                        </select>
                    </div>
                    <button id="ts-convert-btn" class="btn-primary">Convert</button>
                    <button id="ts-example-btn" class="btn-secondary">Example</button>
                    <button id="ts-clear-btn" class="btn-secondary">Clear</button>
                </div>
                
                <div id="ts-result" class="result-panel" style="display: none;">
                    <div class="result-header">
                        <strong>Conversion Result:</strong>
                        <button id="ts-copy-btn" class="btn-icon" title="Copy result">📋</button>
                    </div>
                    <div class="result-content" id="ts-result-content"></div>
                </div>
                
                <div id="ts-error" class="error-message" style="display: none;"></div>
            </div>
            
            <!-- Date to Timestamp Tab -->
            <div class="tab-pane" id="date-to-timestamp">
                <div class="input-group">
                    <label for="date-input">Date/Time:</label>
                    <input type="text" id="date-input" placeholder="Enter date (e.g., 2024-12-21 10:30:00)" autocomplete="off">
                </div>
                
                <div class="options-row">
                    <div class="option-group">
                        <label for="date-timezone">Timezone:</label>
                        <select id="date-timezone">
                            <option value="local" selected>Local</option>
                            <option value="utc">UTC</option>
                        </select>
                    </div>
                    <div class="option-group">
                        <label for="date-unit">Output Unit:</label>
                        <select id="date-unit">
                            <option value="seconds" selected>Seconds</option>
                            <option value="milliseconds">Milliseconds</option>
                        </select>
                    </div>
                    <button id="date-convert-btn" class="btn-primary">Convert</button>
                    <button id="date-example-btn" class="btn-secondary">Example</button>
                    <button id="date-clear-btn" class="btn-secondary">Clear</button>
                </div>
                
                <div id="date-result" class="result-panel" style="display: none;">
                    <div class="result-header">
                        <strong>Timestamp Result:</strong>
                        <button id="date-copy-btn" class="btn-icon" title="Copy result">📋</button>
                    </div>
                    <div class="result-content" id="date-result-content"></div>
                </div>
                
                <div id="date-error" class="error-message" style="display: none;"></div>
            </div>
        </div>
        
        <!-- Current Time Display -->
        <div class="current-time-section">
            <h3>Current Time</h3>
            <div class="current-time-display">
                <div class="time-item">
                    <span class="time-label">UNIX Seconds:</span>
                    <span id="current-seconds" class="time-value">--</span>
                    <button class="btn-icon copy-time" data-target="current-seconds" title="Copy">📋</button>
                </div>
                <div class="time-item">
                    <span class="time-label">UNIX Milliseconds:</span>
                    <span id="current-milliseconds" class="time-value">--</span>
                    <button class="btn-icon copy-time" data-target="current-milliseconds" title="Copy">📋</button>
                </div>
                <div class="time-item">
                    <span class="time-label">Local Time:</span>
                    <span id="current-local" class="time-value">--</span>
                </div>
                <div class="time-item">
                    <span class="time-label">UTC Time:</span>
                    <span id="current-utc" class="time-value">--</span>
                </div>
            </div>
        </div>
    `;
    
    container.appendChild(converterDiv);
    
    // Tab switching
    const tabBtns = converterDiv.querySelectorAll('.tab-btn');
    const tabPanes = converterDiv.querySelectorAll('.tab-pane');
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.dataset.tab;
            
            tabBtns.forEach(b => b.classList.remove('active'));
            tabPanes.forEach(p => p.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById(`${tabId}`).classList.add('active');
        });
    });
    
    // Timestamp to Date conversion
    const tsInput = document.getElementById('ts-input');
    const tsUnit = document.getElementById('ts-unit');
    const tsConvertBtn = document.getElementById('ts-convert-btn');
    const tsResult = document.getElementById('ts-result');
    const tsResultContent = document.getElementById('ts-result-content');
    const tsError = document.getElementById('ts-error');
    const tsCopyBtn = document.getElementById('ts-copy-btn');
    
    function doTimestampConversion() {
        const input = tsInput.value.trim();
        const unit = tsUnit.value;
        
        const result = TimestampConverter.process({ input, unit });
        
        if (result.success) {
            tsError.style.display = 'none';
            tsResult.style.display = 'block';
            
            const r = result.results;
            tsResultContent.innerHTML = `
                <div class="result-row"><span class="label">Detected Unit:</span> <span class="value">${r.unitLabel}</span></div>
                <div class="result-row"><span class="label">ISO 8601 (UTC):</span> <span class="value">${r.isoUtc}</span></div>
                <div class="result-row"><span class="label">ISO 8601 (Local):</span> <span class="value">${r.isoLocal}</span></div>
                <div class="result-row"><span class="label">Readable (UTC ${r.timezoneUtc}):</span> <span class="value">${r.readableUtc}</span></div>
                <div class="result-row"><span class="label">Readable (Local ${r.timezoneLocal}):</span> <span class="value">${r.readableLocal}</span></div>
            `;
            
            // Update copy button
            tsCopyBtn.onclick = () => {
                navigator.clipboard.writeText(r.isoUtc).then(() => {
                    tsCopyBtn.textContent = '✅';
                    setTimeout(() => { tsCopyBtn.textContent = '📋'; }, 1500);
                });
            };
        } else {
            tsResult.style.display = 'none';
            tsError.textContent = result.error;
            tsError.style.display = 'block';
        }
    }
    
    tsConvertBtn.addEventListener('click', doTimestampConversion);
    tsInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') doTimestampConversion();
    });
    
    // Example button
    document.getElementById('ts-example-btn').addEventListener('click', () => {
        tsInput.value = '1703088000';
        tsUnit.value = 'auto';
        doTimestampConversion();
    });
    
    // Clear button
    document.getElementById('ts-clear-btn').addEventListener('click', () => {
        tsInput.value = '';
        tsResult.style.display = 'none';
        tsError.style.display = 'none';
        tsInput.focus();
    });
    
    // Date to Timestamp conversion
    const dateInput = document.getElementById('date-input');
    const dateTz = document.getElementById('date-timezone');
    const dateUnit = document.getElementById('date-unit');
    const dateConvertBtn = document.getElementById('date-convert-btn');
    const dateResult = document.getElementById('date-result');
    const dateResultContent = document.getElementById('date-result-content');
    const dateError = document.getElementById('date-error');
    const dateCopyBtn = document.getElementById('date-copy-btn');
    
    function doDateConversion() {
        const input = dateInput.value.trim();
        const timezone = dateTz.value;
        const unit = dateUnit.value;
        
        const result = TimestampConverter.processDateToTimestamp({ input, unit, timeMode: timezone });
        
        if (result.success) {
            dateError.style.display = 'none';
            dateResult.style.display = 'block';
            
            const r = result.results;
            const outputValue = unit === 'seconds' ? r.timestampSeconds : r.timestampMilliseconds;
            const unitLabel = unit === 'seconds' ? 'seconds' : 'milliseconds';
            
            dateResultContent.innerHTML = `
                <div class="result-row"><span class="label">Timestamp (${unitLabel}):</span> <span class="value highlight">${outputValue}</span></div>
                <div class="result-row"><span class="label">Timestamp (milliseconds):</span> <span class="value">${r.timestampMilliseconds}</span></div>
                <div class="result-row"><span class="label">Timestamp (seconds):</span> <span class="value">${r.timestampSeconds}</span></div>
                <div class="result-row"><span class="label">ISO 8601 (UTC):</span> <span class="value">${r.isoUtc}</span></div>
                <div class="result-row"><span class="label">Parsed as:</span> <span class="value">${r.readableLocal}</span></div>
            `;
            
            // Update copy button
            dateCopyBtn.onclick = () => {
                navigator.clipboard.writeText(String(outputValue)).then(() => {
                    dateCopyBtn.textContent = '✅';
                    setTimeout(() => { dateCopyBtn.textContent = '📋'; }, 1500);
                });
            };
        } else {
            dateResult.style.display = 'none';
            dateError.textContent = result.error;
            dateError.style.display = 'block';
        }
    }
    
    dateConvertBtn.addEventListener('click', doDateConversion);
    dateInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') doDateConversion();
    });
    
    // Example button
    document.getElementById('date-example-btn').addEventListener('click', () => {
        dateInput.value = '2024-12-21 10:30:00';
        dateTz.value = 'local';
        dateUnit.value = 'seconds';
        doDateConversion();
    });
    
    // Clear button
    document.getElementById('date-clear-btn').addEventListener('click', () => {
        dateInput.value = '';
        dateResult.style.display = 'none';
        dateError.style.display = 'none';
        dateInput.focus();
    });
    
    // Current time display - update every second
    function updateCurrentTime() {
        const now = TimestampConverter.getCurrentTimestamp();
        const date = new Date(now.milliseconds);
        
        document.getElementById('current-seconds').textContent = now.seconds.toLocaleString();
        document.getElementById('current-milliseconds').textContent = now.milliseconds.toLocaleString();
        document.getElementById('current-local').textContent = TimestampConverter.formatHumanReadable(date, 'local');
        document.getElementById('current-utc').textContent = TimestampConverter.formatHumanReadable(date, 'utc');
    }
    
    // Copy buttons for current time
    converterDiv.querySelectorAll('.copy-time').forEach(btn => {
        btn.addEventListener('click', function() {
            const targetId = this.dataset.target;
            const value = document.getElementById(targetId).textContent;
            navigator.clipboard.writeText(value).then(() => {
                const original = this.textContent;
                this.textContent = '✅';
                setTimeout(() => { this.textContent = original; }, 1500);
            });
        });
    });
    
    // Start updating current time
    updateCurrentTime();
    const timeInterval = setInterval(updateCurrentTime, 1000);
    
    // Cleanup on tool unmount
    return () => {
        clearInterval(timeInterval);
    };
}

/**
 * Initialize CSV Viewer
 */
function initCsvViewer() {
    if (typeof CsvViewer === 'undefined') return;
    
    const container = document.getElementById('tool-container');
    if (!container) return;
    
    // Create CSV viewer UI
    const csvDiv = document.createElement('div');
    csvDiv.className = 'csv-viewer';
    csvDiv.innerHTML = `
        <div class="converter-tabs">
            <button class="tab-btn active" data-tab="input">Input</button>
            <button class="tab-btn" data-tab="table">Table</button>
        </div>
        
        <div class="converter-content">
            <!-- Input Tab -->
            <div class="tab-pane active" id="csv-input-pane">
                <!-- Options Row (on top) -->
                <div class="options-row">
                    <div class="option-group">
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
                    <div class="option-group" id="csv-custom-delimiter-group" style="display: none;">
                        <label for="csv-custom-delimiter">Custom:</label>
                        <input type="text" id="csv-custom-delimiter" placeholder="e.g. // or ||" maxlength="10" style="width: 80px;">
                    </div>
                    <div class="option-group">
                        <label for="csv-header">Header:</label>
                        <select id="csv-header">
                            <option value="auto" selected>Auto-detect</option>
                            <option value="first_row">First row is header</option>
                            <option value="none">No header</option>
                        </select>
                    </div>
                    <button id="csv-parse-btn" class="btn-primary">Parse & View</button>
                    <button id="csv-example-btn" class="btn-secondary">Example</button>
                    <button id="csv-clear-btn" class="btn-secondary">Clear</button>
                </div>
                
                <!-- Input area (fills remaining space) -->
                <div class="input-group flex-grow">
                    <label for="csv-input-area">CSV Data:</label>
                    <textarea id="csv-input-area" placeholder="Paste your CSV data here...&#10;Example:&#10;Name,Age,City&#10;John,30,NYC&#10;Jane,25,LA" wrap="off"></textarea>
                </div>
                
                <div id="csv-parse-result" class="result-panel" style="display: none;">
                    <div class="result-content" id="csv-parse-result-content"></div>
                </div>
                
                <div id="csv-parse-error" class="error-message" style="display: none;"></div>
            </div>
            
            <!-- Table Tab -->
            <div class="tab-pane" id="csv-table-pane">
                <!-- Search and Filters -->
                <div class="csv-controls">
                    <div class="search-box">
                        <svg viewBox="0 0 24 24" aria-hidden="true" style="width: 16px; height: 16px; flex-shrink: 0;">
                            <path fill="currentColor" d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
                        </svg>
                        <input type="text" id="csv-search" placeholder="Search all columns..." autocomplete="off">
                    </div>
                    
                    <div class="csv-actions">
                        <button id="csv-clear-filters-btn" class="btn-secondary" style="display: none;">Clear Filters</button>
                        <div class="option-group">
                            <label for="csv-page-size">Rows per page:</label>
                            <select id="csv-page-size">
                                <option value="25">25</option>
                                <option value="50">50</option>
                                <option value="100" selected>100</option>
                                <option value="250">250</option>
                            </select>
                        </div>
                        <button id="csv-export-btn" class="btn-primary" disabled>
                            <span class="btn-text">Export CSV</span>
                            <span class="btn-loading" style="display: none;">⏳ Exporting...</span>
                        </button>
                    </div>
                </div>
                
                <!-- Column Filters -->
                <div id="csv-column-filters" class="column-filters" style="display: none;"></div>
                
                <!-- Table -->
                <div class="csv-table-container">
                    <table id="csv-table" class="data-table">
                        <thead id="csv-table-head"></thead>
                        <tbody id="csv-table-body"></tbody>
                    </table>
                </div>
                
                <!-- Pagination -->
                <div class="csv-pagination">
                    <button id="csv-first-page" class="btn-secondary" disabled>First</button>
                    <button id="csv-prev-page" class="btn-secondary" disabled>Previous</button>
                    <span id="csv-page-info" class="page-info">Page 0 of 0</span>
                    <button id="csv-next-page" class="btn-secondary" disabled>Next</button>
                    <button id="csv-last-page" class="btn-secondary" disabled>Last</button>
                </div>
                
                <!-- Row Info -->
                <div id="csv-row-info" class="row-info">Showing 0 of 0 rows</div>
                
                <div id="csv-table-error" class="error-message" style="display: none;"></div>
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
    
    // Tab switching
    const tabBtns = csvDiv.querySelectorAll('.tab-btn');
    const tabPanes = csvDiv.querySelectorAll('.tab-pane');
    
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
    const csvDelimiter = document.getElementById('csv-delimiter');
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
                <div class="result-row"><span class="label">Delimiter:</span> <span class="value">${stats.delimiter === '\t' ? 'Tab' : stats.delimiter || 'Auto'}</span></div>
                <div class="result-row"><span class="label">Delimiter Confidence:</span> <span class="value">${stats.delimiterConfidence}</span></div>
                <div class="result-row"><span class="label">Header Confidence:</span> <span class="value">${stats.headerConfidence}</span></div>
                <div class="result-row"><span class="label">Total Rows:</span> <span class="value">${result.stats.totalRows.toLocaleString()}</span></div>
                <div class="result-row"><span class="label">Columns:</span> <span class="value">${result.stats.columnCount}</span></div>
                ${result.error ? `<div class="result-row"><span class="label">Warning:</span> <span class="value" style="color: var(--color-warning);">${result.error}</span></div>` : ''}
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
                ${headers.map((header, idx) => `
                    <th data-column="${idx}" class="${sortConfig.column === idx ? 'sorted ' + sortConfig.direction : ''}">
                        <div class="th-content">
                            ${header}
                            <button class="sort-btn" data-col="${idx}" aria-label="Sort by ${header}">
                                ${sortConfig.column === idx ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '⇅'}
                            </button>
                        </div>
                    </th>
                `).join('')}
            </tr>
            <tr class="filter-row">
                ${headers.map((header, idx) => `
                    <td>
                        <select class="filter-select" data-col="${idx}" aria-label="Filter ${header}">
                            <option value="">All</option>
                            <option value="contains">Contains</option>
                            <option value="startswith">Starts with</option>
                            <option value="exact">Exact</option>
                        </select>
                        <input type="text" class="filter-input" data-col="${idx}" placeholder="Filter..." aria-label="Filter value for ${header}">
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
        
        // Setup event listeners for dynamic elements only
        setupTableEvents();
    }
    
    // Setup table event listeners (dynamic elements only - sort buttons and filters)
    function setupTableEvents() {
        // Sort buttons
        document.querySelectorAll('.sort-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const col = parseInt(btn.dataset.col);
                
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
        document.querySelectorAll('.filter-select').forEach(select => {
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
        const filterTimeouts = {};
        document.querySelectorAll('.filter-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const col = e.target.dataset.col;
                const value = e.target.value;
                
                // Clear existing timeout
                if (filterTimeouts[col]) {
                    clearTimeout(filterTimeouts[col]);
                }
                
                // Debounce the filter update
                filterTimeouts[col] = setTimeout(() => {
                    if (columnFilters[col]) {
                        columnFilters[col].value = value;
                    }
                    currentPage = 0;
                    renderTable();
                }, 200);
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
        }, 200);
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
    }
    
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
    
    // Cleanup
    return () => {
        // Cleanup any timeouts or intervals
    };
}

/**
 * Tool component registry
 */
const TOOL_COMPONENTS = {
    'json-formatter': initJsonFormatter,
    'xml-formatter': initXmlFormatter,
    'sql-formatter': initSqlFormatter,
    'timestamp-converter': initTimestampConverter,
    'csv-viewer': initCsvViewer
};

/**
 * Initialize tool components when mounted
 */
window.addEventListener('tool-mounted', (e) => {
    const { toolId, component } = e.detail;
    const initFn = TOOL_COMPONENTS[component];
    
    if (initFn) {
        initFn();
    }
});

/**
 * Load version from Service Worker and display it
 */
function loadAppVersion() {
    const versionElement = document.getElementById('app-version');
    if (!versionElement) return;
    
    // Default version if SW is not available
    versionElement.textContent = 'v1.0.0';
    
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready.then(function(registration) {
            // Fetch the service worker file to get the version
            fetch('./service-worker.js')
                .then(response => response.text())
                .then(text => {
                    // Extract version from CACHE_CONFIG
                    const versionMatch = text.match(/version:\s*['"]([^'"]+)['"]/);
                    if (versionMatch && versionMatch[1]) {
                        versionElement.textContent = 'v' + versionMatch[1];
                        console.log('[App] Version loaded:', versionElement.textContent);
                    }
                })
                .catch(error => {
                    console.warn('[App] Could not load version from SW:', error);
                });
        }).catch(error => {
            console.warn('[App] Service Worker not ready:', error);
        });
    }
}

/**
 * Register Service Worker for PWA functionality
 */
function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
        console.log('Service Worker supported');
        
        navigator.serviceWorker.register('./service-worker.js')
            .then(function(registration) {
                console.log('[SW] Registration successful:', registration.scope);
                
                // Check for updates periodically
                registration.addEventListener('updatefound', function() {
                    console.log('[SW] Update found, installing new version');
                });
            })
            .catch(function(error) {
                console.error('[SW] Registration failed:', error);
            });
        
        // Check for updates on visibility change
        document.addEventListener('visibilitychange', function() {
            if ('serviceWorker' in navigator && document.visibilityState === 'visible') {
                navigator.serviceWorker.ready.then(function(registration) {
                    registration.update();
                });
            }
        });
    } else {
        console.log('Service Worker not supported');
    }
}

/**
 * Application initialization
 */
document.addEventListener('DOMContentLoaded', () => {
    console.log('Developer Toolbox initialized');
    
    registerServiceWorker();
    loadAppVersion();
    initTheme();
    initNavigation();
    Router.initRouter();
    
    // Add click handler to header title to navigate to dashboard
    document.querySelector('.header-title').addEventListener('click', (e) => {
        // Prevent triggering when clicking on the theme button
        if (e.target.closest('#theme-toggle')) return;
        Router.navigateTo({ type: 'home' });
    });
    
    // Check for last used tool and navigate if on home
    const lastTool = Router.getLastUsedTool();
    if (lastTool && !window.location.hash) {
        setTimeout(() => {
            Router.navigateTo({ type: 'tool', toolId: lastTool });
        }, 100);
    }
});
