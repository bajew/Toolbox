/**
 * Developer Toolbox - Tool Registry
 * 
 * Central registry for all tools. Add new tools by registering here.
 */

/**
 * Tool category definitions
 */
export const TOOL_CATEGORIES = {
    FORMATTERS: { id: 'formatters', name: 'Formatters', icon: 'format' },
    DATA: { id: 'data', name: 'Data Tools', icon: 'data' },
    CONVERTERS: { id: 'converters', name: 'Converters', icon: 'convert' }
};

/**
 * Tool definition interface:
 * - id: unique identifier
 * - name: display name
 * - description: short description
 * - category: category ID
 * - icon: SVG icon name
 * - component: component name to load
 */
export const TOOL_REGISTRY = [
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
 * @param {string} categoryId - Category ID
 * @returns {Array} Array of tools in the category
 */
export function getToolsByCategory(categoryId) {
    return TOOL_REGISTRY.filter(tool => tool.category === categoryId);
}

/**
 * Get tool by ID
 * @param {string} toolId - Tool ID
 * @returns {Object|undefined} Tool definition or undefined
 */
export function getToolById(toolId) {
    return TOOL_REGISTRY.find(tool => tool.id === toolId);
}

/**
 * Get all categories with their tools
 * @returns {Array} Array of category objects with tools
 */
export function getCategoriesWithTools() {
    return Object.values(TOOL_CATEGORIES).map(category => ({
        ...category,
        tools: getToolsByCategory(category.id)
    }));
}

/**
 * Get all unique categories that have tools
 * @returns {Array} Array of category objects
 */
export function getActiveCategories() {
    const categoriesWithTools = new Set(TOOL_REGISTRY.map(tool => tool.category));
    return Object.values(TOOL_CATEGORIES).filter(cat => categoriesWithTools.has(cat.id));
}
