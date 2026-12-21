/**
 * Developer Toolbox - Tool Registry
 * 
 * Central registry for all tools. Add new tools by registering here.
 */

const TOOL_REGISTRY = (() => {
    /**
     * Tool category definitions
     */
    const TOOL_CATEGORIES = {
        FORMATTERS: { id: 'formatters', name: 'Formatters', icon: 'format' },
        DATA: { id: 'data', name: 'Data Tools', icon: 'data' },
        CONVERTERS: { id: 'converters', name: 'Converters', icon: 'convert' }
    };

    /**
     * Tool definitions
     */
    const TOOLS = [
        {
            id: 'json-formatter',
            name: 'JSON Formatter',
            description: 'Format, extract and validate JSON with log parsing',
            category: 'formatters',
            icon: 'json',
            component: 'json-formatter'
        },
        {
            id: 'xml-formatter',
            name: 'XML Formatter',
            description: 'Format and extract XML from logs',
            category: 'formatters',
            icon: 'xml',
            component: 'xml-formatter'
        },
        {
            id: 'sql-formatter',
            name: 'SQL Formatter',
            description: 'Format T-SQL and SQL queries',
            category: 'formatters',
            icon: 'sql',
            component: 'sql-formatter'
        },
        {
            id: 'csv-viewer',
            name: 'CSV Viewer',
            description: 'View, search and filter CSV files',
            category: 'data',
            icon: 'csv',
            component: 'csv-viewer'
        },
        {
            id: 'timestamp-converter',
            name: 'Timestamp Converter',
            description: 'Convert UNIX timestamps to dates and back',
            category: 'converters',
            icon: 'timestamp',
            component: 'timestamp-converter'
        }
    ];

    /**
     * Get tools by category
     */
    function getToolsByCategory(categoryId) {
        return TOOLS.filter(tool => tool.category === categoryId);
    }

    /**
     * Get tool by ID
     */
    function getToolById(toolId) {
        return TOOLS.find(tool => tool.id === toolId);
    }

    /**
     * Get all active categories that have tools
     */
    function getActiveCategories() {
        const categoriesWithTools = new Set(TOOLS.map(tool => tool.category));
        return Object.values(TOOL_CATEGORIES).filter(cat => categoriesWithTools.has(cat.id));
    }

    return {
        TOOL_CATEGORIES,
        TOOLS,
        getToolsByCategory,
        getToolById,
        getActiveCategories
    };
})();
