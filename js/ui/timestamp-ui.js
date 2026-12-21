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
    const headerTitle = document.querySelector('.header-title span');
    if (headerTitle) {
        headerTitle.textContent = 'Timestamp Converter';
    }
    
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
