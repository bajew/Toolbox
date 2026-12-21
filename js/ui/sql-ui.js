/**
 * SQL Formatter UI Initialization
 * 
 * Uses FormatterBase to create the SQL formatter UI.
 */

function initSqlFormatter() {
    if (typeof SqlFormatter === 'undefined') {
        console.error('SqlFormatter not loaded');
        return;
    }
    
    FormatterBase.createFormatter({
        prefix: 'sql',
        formatterName: 'SQL Formatter',
        processFn: SqlFormatter.process,
        hasMode: false,
        modeOptions: '',
        hasUppercase: true,
        optionsConfig: { uppercase: true, indent: true },
        resultHandler: (result) => {
            // Result handling is done in FormatterBase
        },
        example: `SELECT u.id, u.name, o.total FROM users u INNER JOIN orders o ON u.id = o.user_id WHERE o.total > 100 ORDER BY o.total DESC`,
        infoContent: ''
    });
}
