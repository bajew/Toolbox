/**
 * XML Formatter UI Initialization
 * 
 * Uses FormatterBase to create the XML formatter UI.
 */

function initXmlFormatter() {
    if (typeof XmlFormatter === 'undefined') {
        console.error('XmlFormatter not loaded');
        return;
    }
    
    FormatterBase.createFormatter({
        prefix: 'xml',
        formatterName: 'XML Formatter',
        processFn: XmlFormatter.process,
        hasMode: true,
        modeOptions: '<option value="extract">Extract</option><option value="format_in_place" selected>Format In Place</option>',
        optionsConfig: { mode: true, indent: true },
        resultHandler: (result) => {
            // Result handling is done in FormatterBase
        },
        example: `<root>
  <item id="1"><name>First</name><value>100</value></item>
  <item id="2"><name>Second</name><value>200</value></item>
</root>`,
        infoContent: `<strong>Extract:</strong> Finds all XML elements in text<br><br>
                      <strong>Format In Place:</strong> Formats XML within surrounding text (default)`
    });
}
