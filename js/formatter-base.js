/**
 * FormatterBase - Common UI logic for all formatters (JSON, XML, SQL)
 * 
 * Provides unified UI template and event handling for formatter tools.
 * Each formatter only needs to provide a process() function and configuration.
 */

const FormatterBase = (() => {
    
    /**
     * Common UI template for all formatters
     */
    function getTemplate(prefix, hasMode, modeOptions, hasUppercase) {
        return `
        <div class="dtf-${prefix}-formatter">
            <div class="dtf-tool-controls">
                ${hasMode ? `
                <div class="dtf-control-group">
                    <label for="${prefix}-mode">Mode:</label>
                    <select id="${prefix}-mode">${modeOptions}</select>
                    <button id="${prefix}-info" class="dts-btn-secondary" title="Mode Information" style="margin-left:8px;">
                        ${Icons.get('info')}
                        Info
                    </button>
                </div>
                ` : ''}
                <div class="dtf-control-group">
                    <label for="${prefix}-indent">Indent:</label>
                    <select id="${prefix}-indent">
                        <option value="2">2 spaces</option>
                        <option value="4" ${prefix === 'xml' || prefix === 'sql' ? 'selected' : ''}>4 spaces</option>
                    </select>
                </div>
                ${hasUppercase ? `
                <div class="dtf-control-group">
                    <label for="${prefix}-uppercase">Keywords:</label>
                    <select id="${prefix}-uppercase">
                        <option value="upper">UPPER</option>
                        <option value="lower">lower</option>
                        <option value="auto" selected>Auto</option>
                    </select>
                </div>
                ` : ''}
                <button id="${prefix}-example" class="dts-btn-secondary" title="Load Example">
                    ${Icons.get('example')}
                    Example
                </button>
                <button id="${prefix}-format" class="dts-btn-primary" title="Format (Ctrl+Enter)">
                    ${Icons.get('format')}
                    Format
                </button>
                <button id="${prefix}-undo" class="dts-btn-secondary" title="Undo (Ctrl+Z)" disabled>
                    ${Icons.get('undo')}
                    Undo
                </button>
                <button id="${prefix}-copy" class="dts-btn-secondary" title="Copy to clipboard">
                    ${Icons.get('copy')}
                    Copy
                </button>
                <button id="${prefix}-clear" class="dts-btn-secondary" title="Clear all">
                    ${Icons.get('clear')}
                    Clear
                </button>
            </div>
            
            <div class="dtf-editor-panel">
                <div class="dtf-panel-header">
                    <label id="${prefix}-editor-label">Input</label>
                    <span class="dtf-panel-info" id="${prefix}-editor-info">${prefix === 'json' ? 'Paste JSON or log text' : prefix === 'xml' ? 'Paste XML or log text' : 'Paste code to format'}</span>
                </div>
                <textarea 
                    id="${prefix}-editor-textarea" 
                    class="dtf-editor-input" 
                    placeholder="Paste your ${prefix.toUpperCase()} here..." 
                    spellcheck="false"
                ></textarea>
            </div>
            
            <div id="${prefix}-loading" class="dts-loading-overlay" style="display:none;">
                <div class="dts-spinner"></div>
                <p>Processing...</p>
                <button id="${prefix}-cancel" class="dts-btn-secondary">Cancel</button>
            </div>
            
            ${hasMode ? `
            <div id="${prefix}-info-modal" class="dts-modal" style="display:none;">
                <div class="dts-modal-backdrop"></div>
                <div class="dts-modal-dialog">
                    <div class="dts-modal-header">
                        <h3 class="dts-modal-title">Mode Information</h3>
                        <button class="dts-modal-close" id="${prefix}-info-close" title="Close">
                            ${Icons.get('close')}
                        </button>
                    </div>
                    <div class="dts-modal-body">
                        <div class="dts-modal-content">
                            <p></p>
                        </div>
                    </div>
                    <div class="dts-modal-footer">
                        <button id="${prefix}-info-ok" class="dts-btn-primary">Got it!</button>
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
        const headerTitle = document.querySelector('.dts-header-title span');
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
            editor.classList.remove('dtf-editor-input');
            editor.classList.add('dtf-editor-output');
            undoBtn.disabled = false;
        }
        
        // Switch back to input mode
        function switchToInput() {
            isOutputMode = false;
            editorLabel.textContent = 'Input';
            editor.classList.remove('dtf-editor-output');
            editor.classList.add('dtf-editor-input');
            undoBtn.disabled = true;
        }
        
        // Format handler
        async function doFormat() {
            const input = editor.value.trim();
            if (!input) return;
            
            if (isOutputMode && originalText) {
                // Re-edit: restore original and switch back to input
                editor.value = originalText;
                switchToInput();
                return;
            }
            
            // Save original for undo
            originalText = input;
            
            // Get options
            const options = {
                indent: parseInt(document.getElementById(`${prefix}-indent`).value),
                ...optionsConfig
            };
            
            if (optionsConfig.uppercase) {
                options.uppercase = document.getElementById(`${prefix}-uppercase`).value;
            }
            
            if (optionsConfig.mode) {
                options.mode = document.getElementById(`${prefix}-mode`).value;
            }
            
            // Show loading
            showLoading(true);
            isProcessing = true;
            cancelToken = { cancelled: false };
            
            // Process in background to allow UI update
            await new Promise(resolve => setTimeout(resolve, 10));
            
            try {
                const result = await processFn(input, options, cancelToken);
                
                if (cancelToken.cancelled) {
                    showLoading(false);
                    isProcessing = false;
                    return;
                }
                
                if (result.success) {
                    editor.value = result.output;
                    resultHandler(result);
                    switchToOutput();
                } else {
                    editorInfo.textContent = result.error || 'Format error';
                    editorInfo.style.color = 'var(--color-error)';
                }
            } catch (error) {
                console.error('Format error:', error);
                editorInfo.textContent = 'Format error: ' + error.message;
                editorInfo.style.color = 'var(--color-error)';
            }
            
            showLoading(false);
            isProcessing = false;
        }
        
        // Event listeners
        formatBtn.addEventListener('click', doFormat);
        
        undoBtn.addEventListener('click', () => {
            if (isOutputMode && originalText) {
                editor.value = originalText;
                switchToInput();
            }
        });
        
        copyBtn.addEventListener('click', () => {
            editor.select();
            document.execCommand('copy');
            copyBtn.innerHTML = Icons.get('copySuccess') + ' Copied!';
            setTimeout(() => {
                copyBtn.innerHTML = Icons.get('copy') + ' Copy';
            }, 1500);
        });
        
        clearBtn.addEventListener('click', () => {
            editor.value = '';
            editorInfo.textContent = `${prefix === 'json' ? 'Paste JSON or log text' : prefix === 'xml' ? 'Paste XML or log text' : 'Paste code to format'}`;
            editorInfo.style.color = 'var(--color-text-secondary)';
            switchToInput();
            editor.focus();
        });
        
        exampleBtn.addEventListener('click', () => {
            editor.value = example;
            editorInfo.textContent = `${prefix === 'json' ? 'Paste JSON or log text' : prefix === 'xml' ? 'Paste XML or log text' : 'Paste code to format'}`;
            editorInfo.style.color = 'var(--color-text-secondary)';
            switchToInput();
        });
        
        cancelBtn.addEventListener('click', () => {
            if (cancelToken) {
                cancelToken.cancelled = true;
            }
        });
        
        // Keyboard shortcuts
        editor.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'Enter') {
                e.preventDefault();
                doFormat();
            }
            if (e.ctrlKey && e.key === 'z') {
                e.preventDefault();
                undoBtn.click();
            }
        });
        
        // Info modal
        if (hasMode) {
            const infoBtn = document.getElementById(`${prefix}-info`);
            const infoModal = document.getElementById(`${prefix}-info-modal`);
            const infoClose = document.getElementById(`${prefix}-info-close`);
            const infoOk = document.getElementById(`${prefix}-info-ok`);
            const infoContentEl = infoModal.querySelector('.dts-modal-content p');
            
            infoBtn.addEventListener('click', () => {
                infoContentEl.innerHTML = infoContent;
                infoModal.style.display = 'flex';
            });
            
            const closeModal = () => {
                infoModal.style.display = 'none';
            };
            
            infoClose.addEventListener('click', closeModal);
            infoOk.addEventListener('click', closeModal);
            infoModal.querySelector('.dts-modal-backdrop').addEventListener('click', closeModal);
        }
    }
    
    return {
        createFormatter
    };
})();
