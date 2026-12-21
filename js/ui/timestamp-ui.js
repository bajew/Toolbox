/**
 * Timestamp Converter UI Initialization
 * 
 * Provides UI for converting between timestamps and dates.
 */

function initTimestampConverter() {
    if (typeof TimestampConverter === 'undefined') {
        console.error('TimestampConverter not loaded');
        return;
    }
    
    const container = document.getElementById('tool-container');
    if (!container) return;
    
    // Update header
    const headerTitle = document.querySelector('.dts-header-title span');
    if (headerTitle) {
        headerTitle.textContent = 'Timestamp Converter';
    }
    
    // Create converter UI
    const converterDiv = document.createElement('div');
    converterDiv.className = 'dtc-timestamp-converter';
    converterDiv.innerHTML = `
        <div class="dtc-converter-tabs">
            <button class="dtc-tab-btn active" data-tab="timestamp-to-date">Timestamp to Date</button>
            <button class="dtc-tab-btn" data-tab="date-to-timestamp">Date to Timestamp</button>
        </div>
        
        <div class="dtc-converter-content">
            <!-- Timestamp to Date Tab -->
            <div class="dtc-tab-pane active" id="timestamp-to-date">
                <div class="dtc-input-group">
                    <label for="ts-input">UNIX Timestamp:</label>
                    <input type="text" id="ts-input" placeholder="Enter timestamp (e.g., 1703088000)" autocomplete="off">
                </div>
                
                <div class="dtc-options-row">
                    <div class="dtc-option-group">
                        <label for="ts-unit">Unit:</label>
                        <select id="ts-unit">
                            <option value="auto" selected>Auto-detect</option>
                            <option value="seconds">Seconds</option>
                            <option value="milliseconds">Milliseconds</option>
                        </select>
                    </div>
                    <button id="ts-convert-btn" class="dts-btn-primary">Convert</button>
                    <button id="ts-example-btn" class="dts-btn-secondary">Example</button>
                    <button id="ts-clear-btn" class="dts-btn-secondary">Clear</button>
                </div>
                
                <div id="ts-result" class="dtc-result-panel" style="display: none;">
                    <div class="dtc-result-header">
                        <strong>Conversion Result:</strong>
                        <button id="ts-copy-btn" class="dts-btn-icon" title="Copy result">📋</button>
                    </div>
                    <div class="dtc-result-content" id="ts-result-content"></div>
                </div>
                
                <div id="ts-error" class="dtc-error-message" style="display: none;"></div>
            </div>
            
            <!-- Date to Timestamp Tab -->
            <div class="dtc-tab-pane" id="date-to-timestamp">
                <div class="dtc-input-group">
                    <label for="date-input">Date/Time:</label>
                    <input type="text" id="date-input" placeholder="Enter date (e.g., 2024-12-21 10:30:00)" autocomplete="off">
                </div>
                
                <div class="dtc-options-row">
                    <div class="dtc-option-group">
                        <label for="date-timezone">Timezone:</label>
                        <select id="date-timezone">
                            <option value="local" selected>Local</option>
                            <option value="utc">UTC</option>
                        </select>
                    </div>
                    <div class="dtc-option-group">
                        <label for="date-unit">Output Unit:</label>
                        <select id="date-unit">
                            <option value="seconds" selected>Seconds</option>
                            <option value="milliseconds">Milliseconds</option>
                        </select>
                    </div>
                    <button id="date-convert-btn" class="dts-btn-primary">Convert</button>
                    <button id="date-example-btn" class="dts-btn-secondary">Example</button>
                    <button id="date-clear-btn" class="dts-btn-secondary">Clear</button>
                </div>
                
                <div id="date-result" class="dtc-result-panel" style="display: none;">
                    <div class="dtc-result-header">
                        <strong>Timestamp Result:</strong>
                        <button id="date-copy-btn" class="dts-btn-icon" title="Copy result">📋</button>
                    </div>
                    <div class="dtc-result-content" id="date-result-content"></div>
                </div>
                
                <div id="date-error" class="dtc-error-message" style="display: none;"></div>
            </div>
        </div>
        
        <!-- Current Time Display -->
        <div class="dtc-current-time-section">
            <h3>Current Time</h3>
            <div class="dtc-current-time-display">
                <div class="dtc-time-item">
                    <span class="dtc-time-label">UNIX Seconds:</span>
                    <span id="current-seconds" class="dtc-time-value">--</span>
                    <button class="dts-btn-icon copy-time" data-target="current-seconds" title="Copy">📋</button>
                </div>
                <div class="dtc-time-item">
                    <span class="dtc-time-label">UNIX Milliseconds:</span>
                    <span id="current-milliseconds" class="dtc-time-value">--</span>
                    <button class="dts-btn-icon copy-time" data-target="current-milliseconds" title="Copy">📋</button>
                </div>
                <div class="dtc-time-item">
                    <span class="dtc-time-label">Local Time:</span>
                    <span id="current-local" class="dtc-time-value">--</span>
                </div>
                <div class="dtc-time-item">
                    <span class="dtc-time-label">UTC Time:</span>
                    <span id="current-utc" class="dtc-time-value">--</span>
                </div>
            </div>
        </div>
    `;
    
    container.appendChild(converterDiv);
    
    // Tab switching
    const tabBtns = converterDiv.querySelectorAll('.dtc-tab-btn');
    const tabPanes = converterDiv.querySelectorAll('.dtc-tab-pane');
    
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
    const tsExampleBtn = document.getElementById('ts-example-btn');
    const tsClearBtn = document.getElementById('ts-clear-btn');
    const tsResult = document.getElementById('ts-result');
    const tsResultContent = document.getElementById('ts-result-content');
    const tsError = document.getElementById('ts-error');
    const tsCopyBtn = document.getElementById('ts-copy-btn');
    
    // Date to Timestamp conversion
    const dateInput = document.getElementById('date-input');
    const dateTZ = document.getElementById('date-timezone');
    const dateUnit = document.getElementById('date-unit');
    const dateConvertBtn = document.getElementById('date-convert-btn');
    const dateExampleBtn = document.getElementById('date-example-btn');
    const dateClearBtn = document.getElementById('date-clear-btn');
    const dateResult = document.getElementById('date-result');
    const dateResultContent = document.getElementById('date-result-content');
    const dateError = document.getElementById('date-error');
    const dateCopyBtn = document.getElementById('date-copy-btn');
    
    // Copy result handler
    function copyResult(content) {
        navigator.clipboard.writeText(content).then(() => {
            alert('Copied to clipboard!');
        }).catch(err => {
            console.error('Failed to copy:', err);
        });
    }
    
    tsCopyBtn.addEventListener('click', () => {
        const value = tsResultContent.querySelector('.dtc-result-row .dtc-value')?.textContent;
        if (value) copyResult(value);
    });
    
    dateCopyBtn.addEventListener('click', () => {
        const value = dateResultContent.querySelector('.dtc-result-row .dtc-value')?.textContent;
        if (value) copyResult(value);
    });
    
    // Copy time values
    converterDiv.querySelectorAll('.copy-time').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.dataset.target;
            const target = document.getElementById(targetId);
            if (target) copyResult(target.textContent);
        });
    });
    
    // Timestamp to Date
    tsConvertBtn.addEventListener('click', () => {
        const input = tsInput.value.trim();
        
        // Always hide previous error and result first
        tsError.style.display = 'none';
        tsResult.style.display = 'none';
        
        if (!input) {
            tsError.textContent = 'Please enter a timestamp';
            tsError.style.display = 'block';
            return;
        }
        
        const unit = tsUnit.value;
        const result = TimestampConverter.process({ input, unit });
        
        if (!result.success) {
            tsError.textContent = result.error;
            tsError.style.display = 'block';
        } else {
            tsResult.style.display = 'block';
            const r = result.results;
            tsResultContent.innerHTML = `
                <div class="dtc-result-row"><span class="dtc-label">Detected Unit:</span> <span class="dtc-value">${r.unitLabel}</span></div>
                <div class="dtc-result-row"><span class="dtc-label">ISO 8601 (UTC):</span> <span class="dtc-value">${r.isoUtc}</span></div>
                <div class="dtc-result-row"><span class="dtc-label">ISO 8601 (Local):</span> <span class="dtc-value">${r.isoLocal}</span></div>
                <div class="dtc-result-row"><span class="dtc-label">Readable (UTC ${r.timezoneUtc}):</span> <span class="dtc-value">${r.readableUtc}</span></div>
                <div class="dtc-result-row"><span class="dtc-label">Readable (Local ${r.timezoneLocal}):</span> <span class="dtc-value">${r.readableLocal}</span></div>
            `;
        }
    });
    
    tsExampleBtn.addEventListener('click', () => {
        tsInput.value = '1703088000';
        tsConvertBtn.click();
    });
    
    tsClearBtn.addEventListener('click', () => {
        tsInput.value = '';
        tsResult.style.display = 'none';
        tsError.style.display = 'none';
        tsInput.focus();
    });
    
    // Date to Timestamp
    dateConvertBtn.addEventListener('click', () => {
        const input = dateInput.value.trim();
        
        // Always hide previous error and result first
        dateError.style.display = 'none';
        dateResult.style.display = 'none';
        
        if (!input) {
            dateError.textContent = 'Please enter a date';
            dateError.style.display = 'block';
            return;
        }
        
        const timezone = dateTZ.value;
        const unit = dateUnit.value;
        const result = TimestampConverter.processDateToTimestamp({ input, timezone, unit });
        
        if (!result.success) {
            dateError.textContent = result.error;
            dateError.style.display = 'block';
        } else {
            dateResult.style.display = 'block';
            const r = result.results;
            const unitLabel = unit === 'seconds' ? 'seconds' : 'milliseconds';
            dateResultContent.innerHTML = `
                <div class="dtc-result-row"><span class="dtc-label">Timestamp (${unitLabel}):</span> <span class="dtc-value dtc-highlight">${r.outputValue}</span></div>
                <div class="dtc-result-row"><span class="dtc-label">Timestamp (milliseconds):</span> <span class="dtc-value">${r.timestampMilliseconds}</span></div>
                <div class="dtc-result-row"><span class="dtc-label">Timestamp (seconds):</span> <span class="dtc-value">${r.timestampSeconds}</span></div>
                <div class="dtc-result-row"><span class="dtc-label">ISO 8601 (UTC):</span> <span class="dtc-value">${r.isoUtc}</span></div>
                <div class="dtc-result-row"><span class="dtc-label">Parsed as:</span> <span class="dtc-value">${r.readableLocal}</span></div>
            `;
        }
    });
    
    dateExampleBtn.addEventListener('click', () => {
        dateInput.value = '2024-12-21 10:30:00';
        dateConvertBtn.click();
    });
    
    dateClearBtn.addEventListener('click', () => {
        dateInput.value = '';
        dateResult.style.display = 'none';
        dateError.style.display = 'none';
        dateInput.focus();
    });
    
    // Update current time display
    function updateCurrentTime() {
        const now = new Date();
        const seconds = Math.floor(now.getTime() / 1000);
        const milliseconds = now.getTime();
        
        const currentSeconds = document.getElementById('current-seconds');
        const currentMilliseconds = document.getElementById('current-milliseconds');
        const currentLocal = document.getElementById('current-local');
        const currentUtc = document.getElementById('current-utc');
        
        if (currentSeconds) currentSeconds.textContent = seconds.toLocaleString();
        if (currentMilliseconds) currentMilliseconds.textContent = milliseconds.toLocaleString();
        if (currentLocal) currentLocal.textContent = now.toLocaleString();
        if (currentUtc) currentUtc.textContent = now.toUTCString();
    }
    
    updateCurrentTime();
    setInterval(updateCurrentTime, 1000);
}
