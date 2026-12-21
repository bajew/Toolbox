/**
 * UNIX Timestamp Converter
 * 
 * Converts between UNIX timestamps and human-readable dates
 * Supports seconds, milliseconds, auto-detection
 * Shows UTC and local time with timezone information
 */

const TimestampConverter = (() => {
    
    /**
     * Timestamp unit types
     */
    const UNIT = {
        AUTO: 'auto',
        SECONDS: 'seconds',
        MILLISECONDS: 'milliseconds'
    };

    /**
     * Time mode types
     */
    const TIME_MODE = {
        UTC: 'utc',
        LOCAL: 'local'
    };

    /**
     * Detect if timestamp is likely seconds or milliseconds
     * @param {number} timestamp - Raw timestamp value
     * @returns {string} 'seconds' or 'milliseconds'
     */
    function detectUnit(timestamp) {
        // Current time in seconds (2024)
        const nowInSeconds = Math.floor(Date.now() / 1000);
        // Current time in milliseconds
        const nowInMs = Date.now();
        
        // If timestamp is greater than current time in seconds, it's likely milliseconds
        if (Math.abs(timestamp) > nowInSeconds * 2) {
            return UNIT.MILLISECONDS;
        }
        return UNIT.SECONDS;
    }

    /**
     * Convert timestamp to Date object
     * @param {number} timestamp - Timestamp value
     * @param {string} unit - 'seconds' or 'milliseconds'
     * @returns {Date} Date object
     */
    function timestampToDate(timestamp, unit) {
        if (unit === UNIT.SECONDS) {
            return new Date(timestamp * 1000);
        }
        return new Date(timestamp);
    }

    /**
     * Format date as ISO 8601 string
     * @param {Date} date - Date object
     * @param {boolean} useUtc - Use UTC time
     * @returns {string} ISO 8601 formatted string
     */
    function formatIso8601(date, useUtc = true) {
        if (useUtc) {
            return date.toISOString();
        }
        // Local ISO format
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        const ms = String(date.getMilliseconds()).padStart(3, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}.${ms}`;
    }

    /**
     * Format date as human-readable string
     * @param {Date} date - Date object
     * @param {string} timezone - 'utc' or 'local'
     * @returns {string} Formatted date string
     */
    function formatHumanReadable(date, timezone = TIME_MODE.LOCAL) {
        const options = {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        };

        if (timezone === TIME_MODE.UTC) {
            options.timeZone = 'UTC';
            return new Intl.DateTimeFormat('en-US', options).format(date);
        }
        
        return new Intl.DateTimeFormat('en-US', options).format(date);
    }

    /**
     * Get timezone name and offset
     * @param {boolean} useUtc - Use UTC
     * @returns {string} Timezone string
     */
    function getTimezoneInfo(useUtc = false) {
        if (useUtc) {
            return 'UTC';
        }
        
        const date = new Date();
        const offsetMs = date.getTimezoneOffset() * 60000;
        const offsetHours = Math.abs(Math.floor(offsetMs / 3600000));
        const offsetMins = Math.abs((offsetMs % 3600000) / 60000);
        const sign = offsetMs <= 0 ? '+' : '-';
        
        if (offsetMins === 0) {
            return `Local (${sign}${offsetHours}:00)`;
        }
        return `Local (${sign}${offsetHours}:${String(offsetMins).padStart(2, '0')})`;
    }

    /**
     * Get current timestamp
     * @returns {object} { seconds, milliseconds }
     */
    function getCurrentTimestamp() {
        const now = Date.now();
        return {
            seconds: Math.floor(now / 1000),
            milliseconds: now
        };
    }

    /**
     * Parse input string to number
     * @param {string} input - Input string
     * @returns {object} { success: boolean, value: number, error: string }
     */
    function parseInput(input) {
        const trimmed = input.trim();
        
        if (!trimmed) {
            return { success: false, value: null, error: 'Input is empty' };
        }
        
        // Check for valid number (including negative and decimal)
        if (!/^-?\d+(\.\d+)?$/.test(trimmed)) {
            return { success: false, value: null, error: 'Invalid number format' };
        }
        
        const value = parseFloat(trimmed);
        
        if (isNaN(value)) {
            return { success: false, value: null, error: 'Cannot parse number' };
        }
        
        // Check for reasonable range (year 1970 to 2100)
        const minSeconds = -4294967296; // Year 1970
        const maxSeconds = 4102444800;  // Year 2100
        const minMs = minSeconds * 1000;
        const maxMs = maxSeconds * 1000;
        
        if (value < minMs && value < minSeconds) {
            return { success: false, value: null, error: 'Timestamp too small (before year 1970)' };
        }
        if (value > maxMs && value > maxSeconds) {
            return { success: false, value: null, error: 'Timestamp too large (after year 2100)' };
        }
        
        return { success: true, value, error: null };
    }

    /**
     * Convert date to timestamp
     * @param {string} dateString - Date string in various formats
     * @param {string} unit - 'seconds' or 'milliseconds'
     * @param {string} timeMode - 'utc' or 'local'
     * @returns {object} { success: boolean, value: number, error: string }
     */
    function dateToTimestamp(dateString, unit = UNIT.SECONDS, timeMode = TIME_MODE.LOCAL) {
        let date;
        
        if (timeMode === TIME_MODE.UTC) {
            // Parse as UTC
            date = new Date(Date.parse(dateString + ' UTC'));
        } else {
            // Parse as local
            date = new Date(dateString);
        }
        
        if (isNaN(date.getTime())) {
            return { success: false, value: null, error: 'Invalid date format' };
        }
        
        const timestamp = date.getTime();
        const value = unit === UNIT.SECONDS ? Math.floor(timestamp / 1000) : timestamp;
        
        return { success: true, value, error: null };
    }

    /**
     * Process timestamp conversion
     * @param {object} params - Processing parameters
     * @returns {object} Conversion results
     */
    function process(params) {
        const { input, unit = UNIT.AUTO, timeMode = TIME_MODE.LOCAL } = params;
        
        // Parse input
        const parseResult = parseInput(input);
        if (!parseResult.success) {
            return {
                success: false,
                error: parseResult.error,
                results: null
            };
        }
        
        // Detect unit if auto
        const detectedUnit = unit === UNIT.AUTO ? detectUnit(parseResult.value) : unit;
        
        // Convert to date
        const date = timestampToDate(parseResult.value, detectedUnit);
        
        // Check if date is valid
        if (isNaN(date.getTime())) {
            return {
                success: false,
                error: 'Invalid timestamp value',
                results: null
            };
        }
        
        // Generate results
        const results = {
            input: parseResult.value,
            detectedUnit: detectedUnit,
            unitLabel: detectedUnit === UNIT.SECONDS ? 'seconds' : 'milliseconds',
            date: date,
            isoUtc: formatIso8601(date, true),
            isoLocal: formatIso8601(date, false),
            readableUtc: formatHumanReadable(date, TIME_MODE.UTC),
            readableLocal: formatHumanReadable(date, TIME_MODE.LOCAL),
            timezoneUtc: getTimezoneInfo(true),
            timezoneLocal: getTimezoneInfo(false)
        };
        
        return {
            success: true,
            error: null,
            results: results
        };
    }

    /**
     * Process date to timestamp conversion
     * @param {object} params - Processing parameters
     * @returns {object} Conversion results
     */
    function processDateToTimestamp(params) {
        const { input, unit = UNIT.SECONDS, timeMode = TIME_MODE.LOCAL } = params;
        
        if (!input || !input.trim()) {
            return {
                success: false,
                error: 'Input is empty',
                results: null
            };
        }
        
        const result = dateToTimestamp(input, unit, timeMode);
        
        if (!result.success) {
            return result;
        }
        
        const date = new Date(result.value * (unit === UNIT.SECONDS ? 1000 : 1));
        
        return {
            success: true,
            error: null,
            results: {
                input: input,
                timestampSeconds: Math.floor(result.value / 1000),
                timestampMilliseconds: result.value,
                date: date,
                isoUtc: formatIso8601(date, true),
                readableLocal: formatHumanReadable(date, TIME_MODE.LOCAL)
            }
        };
    }

    // Public API
    return {
        UNIT,
        TIME_MODE,
        process,
        processDateToTimestamp,
        getCurrentTimestamp,
        detectUnit,
        formatHumanReadable,
        getTimezoneInfo
    };
})();
