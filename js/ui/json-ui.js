/**
 * JSON Formatter UI Initialization
 * 
 * Uses FormatterBase to create the JSON formatter UI.
 */

function initJsonFormatter() {
    if (typeof JsonFormatter === 'undefined') {
        console.error('JsonFormatter not loaded');
        return;
    }
    
    FormatterBase.createFormatter({
        prefix: 'json',
        formatterName: 'JSON Formatter',
        processFn: JsonFormatter.process,
        hasMode: true,
        modeOptions: '<option value="extract">Extract</option><option value="format_in_place" selected>Format In Place</option>',
        optionsConfig: { mode: true, indent: true },
        resultHandler: (result) => {
            // Result handling is done in FormatterBase
        },
        example: `12:30:15 INFO Request received
12:30:15 DEBUG Payload: {"id":123,"data":{"name":"Test","values":[1,2,3]},"active":true}
12:30:16 INFO Processing started
12:30:16 DEBUG Nested: {"outer":{"inner":{"deep":"value"}}}
12:30:17 INFO Request completed
12:30:17 DEBUG Result: {"status":"ok","count":42}`,
        infoContent: `<strong>Extract:</strong> Finds all JSON objects in text<br><br>
                      <strong>Format In Place:</strong> Formats JSON within surrounding text (default)`
    });
}
