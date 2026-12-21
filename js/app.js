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
 * Initialize JSON Formatter tool with one-panel UI and background worker
 */
function initJsonFormatter() {
    if (typeof JsonFormatter === 'undefined') return;
    
    const container = document.getElementById('tool-container');
    if (!container) return;
    
    // Update header with tool name
    const headerTitle = document.querySelector('.header-title span');
    if (headerTitle) {
        headerTitle.textContent = 'JSON Formatter';
    }
    
    container.innerHTML = `
        <div class="json-formatter">
            <div class="tool-controls">
                <div class="control-group">
                    <label for="json-mode">Mode:</label>
                    <select id="json-mode">
                        <option value="extract">Extract</option>
                        <option value="format_in_place" selected>Format In Place</option>
                    </select>
                    <button id="json-info" class="btn-secondary" title="Mode Information" style="margin-left:8px;">
                        <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/></svg>
                        Info
                    </button>
                </div>
                <div class="control-group">
                    <label for="json-indent">Indent:</label>
                    <select id="json-indent">
                        <option value="2">2 spaces</option>
                        <option value="4">4 spaces</option>
                    </select>
                </div>
                <button id="json-example" class="btn-secondary" title="Load Example">
                    <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>
                    Example
                </button>
                <button id="json-format" class="btn-primary" title="Format JSON (Ctrl+Enter)">
                    <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
                    Format
                </button>
                <button id="json-undo" class="btn-secondary" title="Undo (Ctrl+Z)" disabled>
                    <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
                    Undo
                </button>
                <button id="json-copy" class="btn-secondary" title="Copy to clipboard">
                    <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
                    Copy
                </button>
                <button id="json-clear" class="btn-secondary" title="Clear all">
                    <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                    Clear
                </button>
            </div>
            
            <div class="editor-panel">
                <div class="panel-header">
                    <label id="editor-label">Input</label>
                    <span class="panel-info" id="editor-info">Paste JSON or log text</span>
                </div>
                <textarea 
                    id="editor-textarea" 
                    class="editor-input" 
                    placeholder="Paste your JSON or log text here..." 
                    spellcheck="false"
                ></textarea>
            </div>
            
            <!-- Loading Spinner Overlay -->
            <div id="json-loading" class="loading-overlay" style="display:none;">
                <div class="spinner"></div>
                <p>Processing...</p>
                <button id="json-cancel" class="btn-secondary">Cancel</button>
            </div>
            
            <!-- Mode Info Modal -->
            <div id="json-info-modal" class="modal" style="display:none;">
                <div class="modal-backdrop"></div>
                <div class="modal-dialog">
                    <div class="modal-header">
                        <h3>Mode Information</h3>
                        <button class="modal-close" id="json-info-close" title="Close">
                            <svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                        </button>
                    </div>
                    <div class="modal-body">
                        <div class="mode-info-item">
                            <h4><span class="tooltip-strong">Extract</span></h4>
                            <p>Finds and extracts all JSON payloads from log text, outputting only the JSON objects/arrays. Use this mode when you have log files with embedded JSON and want to isolate just the JSON data.</p>
                        </div>
                        <div class="mode-info-item">
                            <h4><span class="tooltip-strong">Format In Place</span> <span class="badge-default">Default</span></h4>
                            <p>Formats JSON within log text while preserving surrounding content. The log structure remains intact, but JSON payloads are pretty-printed with proper indentation. Best for reading logs with embedded JSON.</p>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button id="json-info-ok" class="btn-primary">Got it!</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Get elements
    const modeSelect = document.getElementById('json-mode');
    const indentSelect = document.getElementById('json-indent');
    const formatBtn = document.getElementById('json-format');
    const undoBtn = document.getElementById('json-undo');
    const copyBtn = document.getElementById('json-copy');
    const clearBtn = document.getElementById('json-clear');
    const cancelBtn = document.getElementById('json-cancel');
    const editor = document.getElementById('editor-textarea');
    const editorLabel = document.getElementById('editor-label');
    const editorInfo = document.getElementById('editor-info');
    const loadingOverlay = document.getElementById('json-loading');
    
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
    
    // Switch to output mode
    function switchToOutput() {
        isOutputMode = true;
        editorLabel.textContent = 'Output';
        editor.classList.remove('editor-input');
        editor.classList.add('editor-output');
        editor.readOnly = true;
        undoBtn.disabled = false;
    }
    
    // Switch back to input mode
    function switchToInput() {
        isOutputMode = false;
        editorLabel.textContent = 'Input';
        editor.classList.remove('editor-output');
        editor.classList.add('editor-input');
        editor.readOnly = false;
        undoBtn.disabled = true;
        editor.focus();
    }
    
    // Process JSON (with background worker for large files)
    async function processJson(inputText, mode, options) {
        const LARGE_FILE_THRESHOLD = 100 * 1024; // 100KB
        
        if (inputText.length > LARGE_FILE_THRESHOLD) {
            // Use background processing for large files
            return await processInBackground(inputText, mode, options);
        } else {
            // Process directly for small files
            return JsonFormatter.process(inputText, mode, options);
        }
    }
    
    // Background processing with cancellation
    function processInBackground(inputText, mode, options) {
        return new Promise((resolve, reject) => {
            cancelToken = {};
            const aborted = () => cancelToken.aborted;
            
            // Create a timeout-based "worker" simulation
            // In a real implementation, this would be a Web Worker
            const timeoutId = setTimeout(() => {
                if (!aborted()) {
                    const result = JsonFormatter.process(inputText, mode, options);
                    resolve(result);
                }
            }, 100); // Allow UI to update before processing
            
            cancelToken.cancel = () => {
                clearTimeout(timeoutId);
                cancelToken.aborted = true;
                reject(new Error('Processing cancelled'));
            };
        });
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
            const mode = modeSelect.value;
            const indentSize = parseInt(indentSelect.value);
            const options = { indentSize: indentSize };
            
            const result = await processJson(inputText, mode, options);
            
            if (cancelToken && cancelToken.aborted) {
                return; // Cancelled
            }
            
            // Store original for undo
            originalText = inputText;
            
            // Update editor with result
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
                editorInfo.textContent = mode === 'format_in_place' ? 'Formatted in place' : 'Formatted';
            }
            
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
            // Fallback for older browsers
            editor.select();
            document.execCommand('copy');
        }
    }
    
    // Clear function
    function doClear() {
        editor.value = '';
        originalText = '';
        editorInfo.textContent = 'Paste JSON or log text';
        switchToInput();
    }
    
    // Cancel function
    function doCancel() {
        if (cancelToken && cancelToken.cancel) {
            cancelToken.cancel();
        }
    }
    
    // Example data - fits all 4 modes
    const EXAMPLE_JSON = `12:30:15 INFO Request received
12:30:15 DEBUG Payload: {"id":123,"data":{"name":"Test","values":[1,2,3]},"active":true}
12:30:16 INFO Processing started
12:30:16 DEBUG Nested: {"outer":{"inner":{"deep":"value"}}}
12:30:17 INFO Request completed
12:30:17 DEBUG Result: {"status":"ok","count":42}`;
    
    // Load example function
    function doLoadExample() {
        editor.value = EXAMPLE_JSON;
        originalText = EXAMPLE_JSON;
        editorInfo.textContent = 'Example loaded - ready to format';
        switchToInput();
        editor.focus();
    }
    
    // Event listeners
    const exampleBtn = document.getElementById('json-example');
    if (exampleBtn) {
        exampleBtn.addEventListener('click', doLoadExample);
    }
    
    // Info modal
    const infoBtn = document.getElementById('json-info');
    const infoModal = document.getElementById('json-info-modal');
    const infoCloseBtn = document.getElementById('json-info-close');
    const infoBackdrop = document.querySelector('#json-info-modal .modal-backdrop');
    const infoOkBtn = document.getElementById('json-info-ok');
    
    if (infoBtn && infoModal) {
        infoBtn.addEventListener('click', () => {
            infoModal.style.display = 'flex';
        });
        
        const closeInfoModal = () => {
            infoModal.style.display = 'none';
        };
        
        if (infoCloseBtn) {
            infoCloseBtn.addEventListener('click', closeInfoModal);
        }
        
        if (infoOkBtn) {
            infoOkBtn.addEventListener('click', closeInfoModal);
        }
        
        if (infoBackdrop) {
            infoBackdrop.addEventListener('click', closeInfoModal);
        }
        
        // Close on Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && infoModal.style.display === 'flex') {
                closeInfoModal();
            }
        });
    }
    
    formatBtn.addEventListener('click', doFormat);
    undoBtn.addEventListener('click', doUndo);
    copyBtn.addEventListener('click', doCopy);
    clearBtn.addEventListener('click', doClear);
    cancelBtn.addEventListener('click', doCancel);
    
    // Keyboard shortcuts
    editor.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key === 'Enter') {
            e.preventDefault();
            if (!isOutputMode) doFormat();
        } else if (e.ctrlKey && e.key === 'z') {
            e.preventDefault();
            if (isOutputMode) doUndo();
        }
    });
    
    // Auto-focus editor
    editor.focus();
}

/**
 * Initialize XML Formatter tool with one-panel UI and background worker
 */
function initXmlFormatter() {
    if (typeof XmlFormatter === 'undefined') return;
    
    const container = document.getElementById('tool-container');
    if (!container) return;
    
    // Update header with tool name
    const headerTitle = document.querySelector('.header-title span');
    if (headerTitle) {
        headerTitle.textContent = 'XML Formatter';
    }
    
    container.innerHTML = `
        <div class="xml-formatter">
            <div class="tool-controls">
                <div class="control-group">
                    <label for="xml-mode">Mode:</label>
                    <select id="xml-mode">
                        <option value="extract">Extract</option>
                        <option value="format_in_place" selected>Format In Place</option>
                    </select>
                    <button id="xml-info" class="btn-secondary" title="Mode Information" style="margin-left:8px;">
                        <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/></svg>
                        Info
                    </button>
                </div>
                <div class="control-group">
                    <label for="xml-indent">Indent:</label>
                    <select id="xml-indent">
                        <option value="2">2 spaces</option>
                        <option value="4" selected>4 spaces</option>
                    </select>
                </div>
                <button id="xml-example" class="btn-secondary" title="Load Example">
                    <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>
                    Example
                </button>
                <button id="xml-format" class="btn-primary" title="Format XML (Ctrl+Enter)">
                    <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
                    Format
                </button>
                <button id="xml-undo" class="btn-secondary" title="Undo (Ctrl+Z)" disabled>
                    <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
                    Undo
                </button>
                <button id="xml-copy" class="btn-secondary" title="Copy to clipboard">
                    <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
                    Copy
                </button>
                <button id="xml-clear" class="btn-secondary" title="Clear all">
                    <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                    Clear
                </button>
            </div>
            
            <div class="editor-panel">
                <div class="panel-header">
                    <label id="xml-editor-label">Input</label>
                    <span class="panel-info" id="xml-editor-info">Paste XML or log text</span>
                </div>
                <textarea 
                    id="xml-editor-textarea" 
                    class="editor-input" 
                    placeholder="Paste your XML or log text here..." 
                    spellcheck="false"
                ></textarea>
            </div>
            
            <div id="xml-loading" class="loading-overlay" style="display:none;">
                <div class="spinner"></div>
                <p>Processing...</p>
                <button id="xml-cancel" class="btn-secondary">Cancel</button>
            </div>
            
            <!-- Mode Info Modal -->
            <div id="xml-info-modal" class="modal" style="display:none;">
                <div class="modal-backdrop"></div>
                <div class="modal-dialog">
                    <div class="modal-header">
                        <h3>Mode Information</h3>
                        <button class="modal-close" id="xml-info-close" title="Close">
                            <svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                        </button>
                    </div>
                    <div class="modal-body">
                        <div class="mode-info-item">
                            <h4><span class="tooltip-strong">Extract</span></h4>
                            <p>Finds and extracts all XML fragments from log text, outputting only the XML elements. Use this mode when you have log files with embedded XML and want to isolate just the XML data.</p>
                        </div>
                        <div class="mode-info-item">
                            <h4><span class="tooltip-strong">Format In Place</span> <span class="badge-default">Default</span></h4>
                            <p>Formats XML within log text while preserving surrounding content. The log structure remains intact, but XML fragments are pretty-printed with proper indentation. Best for reading logs with embedded XML.</p>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button id="xml-info-ok" class="btn-primary">Got it!</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Get elements
    const modeSelect = document.getElementById('xml-mode');
    const indentSelect = document.getElementById('xml-indent');
    const formatBtn = document.getElementById('xml-format');
    const undoBtn = document.getElementById('xml-undo');
    const copyBtn = document.getElementById('xml-copy');
    const clearBtn = document.getElementById('xml-clear');
    const cancelBtn = document.getElementById('xml-cancel');
    const editor = document.getElementById('xml-editor-textarea');
    const editorLabel = document.getElementById('xml-editor-label');
    const editorInfo = document.getElementById('xml-editor-info');
    const loadingOverlay = document.getElementById('xml-loading');
    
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
    
    // Switch to output mode
    function switchToOutput() {
        isOutputMode = true;
        editorLabel.textContent = 'Output';
        editor.classList.remove('editor-input');
        editor.classList.add('editor-output');
        editor.readOnly = true;
        undoBtn.disabled = false;
    }
    
    // Switch back to input mode
    function switchToInput() {
        isOutputMode = false;
        editorLabel.textContent = 'Input';
        editor.classList.remove('editor-output');
        editor.classList.add('editor-input');
        editor.readOnly = false;
        undoBtn.disabled = true;
        editor.focus();
    }
    
    // Background processing with cancellation
    function processInBackground(inputText, mode, options) {
        return new Promise((resolve, reject) => {
            cancelToken = {};
            const aborted = () => cancelToken.aborted;
            
            const timeoutId = setTimeout(() => {
                if (!aborted()) {
                    const result = XmlFormatter.process(inputText, mode, options);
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
    
    // Process XML
    async function processXml(inputText, mode, options) {
        const LARGE_FILE_THRESHOLD = 100 * 1024; // 100KB
        
        if (inputText.length > LARGE_FILE_THRESHOLD) {
            return await processInBackground(inputText, mode, options);
        }
        
        return XmlFormatter.process(inputText, mode, options);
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
            const mode = modeSelect.value;
            const indentSize = parseInt(indentSelect.value);
            const options = { indentSize: indentSize };
            
            const result = await processXml(inputText, mode, options);
            
            if (cancelToken && cancelToken.aborted) {
                return;
            }
            
            originalText = inputText;
            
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
                editorInfo.textContent = mode === 'format_in_place' ? 'Formatted in place' : 'Formatted';
            }
            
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
        try {
            await navigator.clipboard.writeText(editor.value);
            const originalText = editorInfo.textContent;
            editorInfo.textContent = 'Copied to clipboard!';
            setTimeout(() => {
                editorInfo.textContent = originalText;
            }, 2000);
        } catch (err) {
            console.error('Copy failed:', err);
            editorInfo.textContent = 'Copy failed';
        }
    }
    
    // Clear function
    function doClear() {
        editor.value = '';
        originalText = '';
        editorInfo.textContent = 'Paste XML or log text';
        switchToInput();
    }
    
    // Cancel function
    function doCancel() {
        if (cancelToken && cancelToken.cancel) {
            cancelToken.cancel();
        }
    }
    
    // Example data - fits all modes
    const EXAMPLE_XML = `INFO Application started
DEBUG Response: <Response><Status>OK</Status><Items><Item id="1" name="First"/><Item id="2" name="Second"/></Items></Response>
INFO Processing complete
DEBUG Nested: <Data><User><Name>John</Name><Age>30</Age></User><Settings><Theme>dark</Theme><Lang>en</Lang></Settings></Data>
WARN Error: <Error code="404" message="Not found"/>`;
    
    // Load example function
    function doLoadExample() {
        editor.value = EXAMPLE_XML;
        originalText = EXAMPLE_XML;
        editorInfo.textContent = 'Example loaded - ready to format';
        switchToInput();
        editor.focus();
    }
    
    // Event listeners
    const exampleBtn = document.getElementById('xml-example');
    if (exampleBtn) {
        exampleBtn.addEventListener('click', doLoadExample);
    }
    
    // Info modal
    const infoBtn = document.getElementById('xml-info');
    const infoModal = document.getElementById('xml-info-modal');
    const infoCloseBtn = document.getElementById('xml-info-close');
    const infoBackdrop = document.querySelector('#xml-info-modal .modal-backdrop');
    const infoOkBtn = document.getElementById('xml-info-ok');
    
    if (infoBtn && infoModal) {
        infoBtn.addEventListener('click', () => {
            infoModal.style.display = 'flex';
        });
        
        const closeInfoModal = () => {
            infoModal.style.display = 'none';
        };
        
        if (infoCloseBtn) {
            infoCloseBtn.addEventListener('click', closeInfoModal);
        }
        
        if (infoOkBtn) {
            infoOkBtn.addEventListener('click', closeInfoModal);
        }
        
        if (infoBackdrop) {
            infoBackdrop.addEventListener('click', closeInfoModal);
        }
        
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && infoModal.style.display === 'flex') {
                closeInfoModal();
            }
        });
    }
    
    formatBtn.addEventListener('click', doFormat);
    undoBtn.addEventListener('click', doUndo);
    copyBtn.addEventListener('click', doCopy);
    clearBtn.addEventListener('click', doClear);
    cancelBtn.addEventListener('click', doCancel);
    
    // Keyboard shortcuts
    editor.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key === 'Enter') {
            e.preventDefault();
            if (!isOutputMode) doFormat();
        } else if (e.ctrlKey && e.key === 'z') {
            e.preventDefault();
            if (isOutputMode) doUndo();
        }
    });
    
    // Auto-focus editor
    editor.focus();
}

/**
 * Initialize SQL Formatter component
 */
function initSqlFormatter() {
    const container = document.getElementById('tool-container');
    if (!container) return;
    
    // Update header with tool name
    const headerTitle = document.querySelector('.header-title span');
    if (headerTitle) {
        headerTitle.textContent = 'SQL Formatter';
    }
    
    container.innerHTML = `
        <div class="sql-formatter">
            <div class="tool-controls">
                <div class="control-group">
                    <label for="sql-indent">Indent:</label>
                    <select id="sql-indent">
                        <option value="2">2 spaces</option>
                        <option value="4" selected>4 spaces</option>
                    </select>
                </div>
                <div class="control-group">
                    <label for="sql-uppercase">Keywords:</label>
                    <select id="sql-uppercase">
                        <option value="upper" selected>Uppercase</option>
                        <option value="preserve">Preserve</option>
                    </select>
                </div>
                <button id="sql-example" class="btn-secondary" title="Load Example">
                    <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>
                    Example
                </button>
                <button id="sql-format" class="btn-primary" title="Format SQL (Ctrl+Enter)">
                    <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
                    Format
                </button>
                <button id="sql-undo" class="btn-secondary" title="Undo (Ctrl+Z)" disabled>
                    <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
                    Undo
                </button>
                <button id="sql-copy" class="btn-secondary" title="Copy to clipboard">
                    <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
                    Copy
                </button>
                <button id="sql-clear" class="btn-secondary" title="Clear all">
                    <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                    Clear
                </button>
            </div>
            
            <div class="editor-panel">
                <div class="panel-header">
                    <label id="sql-editor-label">Input</label>
                    <span class="panel-info" id="sql-editor-info">Paste SQL query</span>
                </div>
                <textarea 
                    id="sql-editor-textarea" 
                    class="editor-input" 
                    placeholder="Paste your SQL query here..." 
                    spellcheck="false"
                ></textarea>
            </div>
            
            <!-- Loading Spinner Overlay -->
            <div id="sql-loading" class="loading-overlay" style="display:none;">
                <div class="spinner"></div>
                <p>Processing...</p>
                <button id="sql-cancel" class="btn-secondary">Cancel</button>
            </div>
            
            <!-- Mode Info Modal -->
            <div id="sql-info-modal" class="modal" style="display:none;">
                <div class="modal-backdrop"></div>
                <div class="modal-dialog">
                    <div class="modal-header">
                        <h3>SQL Formatter Information</h3>
                        <button class="modal-close" id="sql-info-close" title="Close">
                            <svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                        </button>
                    </div>
                    <div class="modal-body">
                        <div class="mode-info-item">
                            <h4><span class="tooltip-strong">Best-Effort Formatting</span></h4>
                            <p>This formatter uses a tokenizer-based approach to format SQL queries. It recognizes common SQL keywords, identifiers, strings, comments, and operators.</p>
                        </div>
                        <div class="mode-info-item">
                            <h4><span class="tooltip-strong">T-SQL Focus</span></h4>
                            <p>Optimized for T-SQL (SQL Server) syntax, including bracketed identifiers [<code>column</code>], string literals (<code>'value'</code>), and T-SQL specific keywords like <code>GO</code>, <code>WITH</code>, <code>RECURSIVE</code>.</p>
                        </div>
                        <div class="mode-info-item">
                            <h4><span class="tooltip-strong">Features</span></h4>
                            <ul>
                                <li>Proper keyword formatting and line breaks</li>
                                <li>Support for strings, comments (-- and /* */), and identifiers</li>
                                <li>Preserves string content and comments verbatim</li>
                                <li>Configurable indentation (2 or 4 spaces)</li>
                                <li>Optional keyword uppercasing</li>
                            </ul>
                        </div>
                        <div class="mode-info-item">
                            <h4><span class="tooltip-strong">Limitations</span></h4>
                            <p>This is a best-effort formatter, not a full SQL parser. Complex dialects or non-standard syntax may not format perfectly. The formatter does not validate SQL syntax or execute queries.</p>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button id="sql-info-ok" class="btn-primary">Got it!</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Get elements
    const indentSelect = document.getElementById('sql-indent');
    const uppercaseSelect = document.getElementById('sql-uppercase');
    const formatBtn = document.getElementById('sql-format');
    const undoBtn = document.getElementById('sql-undo');
    const copyBtn = document.getElementById('sql-copy');
    const clearBtn = document.getElementById('sql-clear');
    const exampleBtn = document.getElementById('sql-example');
    const infoBtn = document.getElementById('sql-info');
    const cancelBtn = document.getElementById('sql-cancel');
    const editor = document.getElementById('sql-editor-textarea');
    const editorLabel = document.getElementById('sql-editor-label');
    const editorInfo = document.getElementById('sql-editor-info');
    const loadingOverlay = document.getElementById('sql-loading');
    const infoModal = document.getElementById('sql-info-modal');
    
    // State
    let originalText = '';
    let isOutputMode = false;
    let isProcessing = false;
    let cancelToken = null;
    
    // Example SQL query
    const exampleSql = `-- Sample T-SQL query with CTE
WITH EmployeeCTE AS (
    SELECT 
        EmployeeID,
        FirstName,
        LastName,
        DepartmentID,
        Salary
    FROM Employees
    WHERE IsActive = 1
)
SELECT 
    e.FirstName + ' ' + e.LastName AS FullName,
    d.DepartmentName,
    e.Salary,
    CASE 
        WHEN e.Salary > 50000 THEN 'High'
        WHEN e.Salary > 30000 THEN 'Medium'
        ELSE 'Low'
    END AS SalaryLevel
FROM EmployeeCTE e
INNER JOIN Departments d ON e.DepartmentID = d.DepartmentID
WHERE e.Salary > 25000
ORDER BY e.Salary DESC;

-- Another query
SELECT TOP 10 * FROM Orders WHERE OrderDate > '2024-01-01';`;
    
    // Show/Hide loading overlay
    function showLoading(show) {
        loadingOverlay.style.display = show ? 'flex' : 'none';
        editor.disabled = show;
        formatBtn.disabled = show;
    }
    
    // Switch to output mode
    function switchToOutput() {
        isOutputMode = true;
        editorLabel.textContent = 'Output';
        editor.classList.remove('editor-input');
        editor.classList.add('editor-output');
        editor.readOnly = true;
        undoBtn.disabled = false;
    }
    
    // Switch back to input mode
    function switchToInput() {
        isOutputMode = false;
        editorLabel.textContent = 'Input';
        editor.classList.remove('editor-output');
        editor.classList.add('editor-input');
        editor.readOnly = false;
        undoBtn.disabled = true;
        editor.focus();
    }
    
    // Background processing with cancellation
    function processInBackground(inputText, options) {
        return new Promise((resolve, reject) => {
            cancelToken = {};
            const aborted = () => cancelToken.aborted;
            
            const timeoutId = setTimeout(() => {
                if (!aborted()) {
                    const result = SqlFormatter.process(inputText, options);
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
    
    // Process SQL
    async function processSql(inputText, options) {
        const LARGE_FILE_THRESHOLD = 100 * 1024; // 100KB
        
        if (inputText.length > LARGE_FILE_THRESHOLD) {
            return await processInBackground(inputText, options);
        }
        
        return SqlFormatter.process(inputText, options);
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
            const indentSize = parseInt(indentSelect.value);
            const uppercaseKeywords = uppercaseSelect.value === 'upper';
            const options = { indentSize, uppercaseKeywords };
            
            const result = await processSql(inputText, options);
            
            if (cancelToken && cancelToken.aborted) {
                return;
            }
            
            originalText = inputText;
            
            if (result.success) {
                editor.value = result.result;
                editorInfo.textContent = `${result.tokenCount || 0} tokens formatted`;
                switchToOutput();
            } else {
                editor.value = result.result || inputText;
                editorInfo.textContent = 'Formatted (with issues)';
                switchToOutput();
            }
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
            const originalText = editorInfo.textContent;
            editorInfo.textContent = 'Copied to clipboard!';
            setTimeout(() => {
                editorInfo.textContent = originalText;
            }, 2000);
        } catch (err) {
            console.error('Copy failed:', err);
        }
    }
    
    // Clear function
    function doClear() {
        editor.value = '';
        editorInfo.textContent = 'Paste SQL query';
        switchToInput();
        editor.focus();
    }
    
    // Load example
    function loadExample() {
        editor.value = exampleSql;
        editorInfo.textContent = `${exampleSql.length} characters`;
        switchToInput();
        editor.focus();
    }
    
    // Show info modal
    function showInfo() {
        infoModal.style.display = 'flex';
    }
    
    // Hide info modal
    function hideInfo() {
        infoModal.style.display = 'none';
    }
    
    // Event listeners
    formatBtn.addEventListener('click', doFormat);
    undoBtn.addEventListener('click', doUndo);
    copyBtn.addEventListener('click', doCopy);
    clearBtn.addEventListener('click', doClear);
    exampleBtn.addEventListener('click', loadExample);
    infoBtn.addEventListener('click', showInfo);
    cancelBtn.addEventListener('click', () => {
        if (cancelToken) cancelToken.cancel();
    });
    
    // Modal close handlers
    document.getElementById('sql-info-close').addEventListener('click', hideInfo);
    document.getElementById('sql-info-ok').addEventListener('click', hideInfo);
    infoModal.querySelector('.modal-backdrop').addEventListener('click', hideInfo);
    
    // Keyboard shortcuts
    editor.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key === 'Enter') {
            e.preventDefault();
            if (!isOutputMode) doFormat();
        } else if (e.ctrlKey && e.key === 'z') {
            e.preventDefault();
            if (isOutputMode) doUndo();
        }
    });
    
    // Auto-focus editor
    editor.focus();
}

/**
 * Tool component registry
 */
const TOOL_COMPONENTS = {
    'json-formatter': initJsonFormatter,
    'xml-formatter': initXmlFormatter,
    'sql-formatter': initSqlFormatter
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
    initTheme();
    initNavigation();
    Router.initRouter();
    
    // Check for last used tool and navigate if on home
    const lastTool = Router.getLastUsedTool();
    if (lastTool && !window.location.hash) {
        setTimeout(() => {
            Router.navigateTo({ type: 'tool', toolId: lastTool });
        }, 100);
    }
});
