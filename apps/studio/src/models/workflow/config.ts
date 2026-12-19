import { z } from 'zod';

export const WorkflowBrowserApp = z.enum([
  'chrome',
  'firefox',
  'safari',
  'edge',
  'brave',
]);

export const WorkflowConfigs = {
  Browser: z.object({
    name: WorkflowBrowserApp.describe('The browser engine to use'),
    headless: z.boolean().default(true).describe('Whether to run in background mode'),
  }).strict(),
  WebNavigate: z.object({ 
    url: z.string().url().describe('The destination URL to navigate to') 
  }).strict(),
  WebWaitForSelector: z.object({
    selector: z.string().min(1).describe('The selector value'),
    selectorType: z.enum(['css', 'xpath', 'text', 'custom', 'id', 'name', 'linkText', 'tagName', 'className']).default('css').optional().describe('Selector query type'),
    timeoutMs: z.number().int().positive().max(120_000).default(15000).describe('Timeout in milliseconds'),
  }).strict(),
  WebClick: z.object({ 
    selector: z.string().min(1).describe('The selector value'),
    selectorType: z.enum(['css', 'xpath', 'text', 'custom', 'id', 'name', 'linkText', 'tagName', 'className']).default('css').optional().describe('Selector query type'),
  }).strict(),
  WebType: z.object({
    selector: z.string().min(1).describe('The selector value'),
    selectorType: z.enum(['css', 'xpath', 'text', 'custom', 'id', 'name', 'linkText', 'tagName', 'className']).default('css').optional().describe('Selector query type'),
    text: z.string().describe('The text to enter into the field'),
    clear: z.boolean().default(true).describe('Whether to clear existing text before typing'),
  }).strict(),
  WebEvaluate: z.object({
    script: z.string().min(1).describe('JavaScript code to execute in the browser context'),
    args: z.array(z.unknown()).optional().describe('Arguments to pass to the script'),
    saveAs: z.string().min(1).default('value').describe('Variable name to store the script result'),
  }).strict(),
  WebScreenshot: z.object({
    fullPage: z.boolean().default(false).describe('Whether to capture the entire page height'),
    saveAs: z.string().min(1).default('screenshot').describe('Variable name to store the screenshot identifier'),
  }).strict(),
  WebClose: z.object({}).strict(),
  WebScrape: z.object({
    selector: z.string().min(1).describe('The selector value'),
    selectorType: z.enum(['css', 'xpath', 'text', 'custom', 'id', 'name', 'linkText', 'tagName', 'className']).default('css').optional().describe('Selector query type'),
    property: z.enum(['text', 'html', 'xhtml', 'outerHTML', 'value', 'href', 'src']).default('text').describe('The property to scrape'),
    saveAs: z.string().min(1).default('scraped_data').describe('Variable name to store the scraped result'),
  }).strict(),
  WebKeyPress: z.object({
    selector: z.string().optional().describe('The element selector value (optional)'),
    selectorType: z.enum(['css', 'xpath', 'text', 'custom', 'id', 'name', 'linkText', 'tagName', 'className']).default('css').optional().describe('Selector query type'),
    keys: z.array(z.string().min(1)).min(1).describe('Array of keys to press (e.g. ["Control", "C"])'),
  }).strict(),
  OSOpenApp: z.object({
    app: z.string().min(1).describe('Application name or absolute path'),
    args: z.array(z.string()).default([]).describe('CLI arguments for the application'),
  }).strict(),
  OSFocusApp: z.object({ 
    title: z.string().min(1).describe('The title of the window to bring to front') 
  }).strict(),
  OSRunCmd: z.object({
    command: z.string().min(1).describe('The terminal command to execute'),
    args: z.array(z.string()).default([]).describe('Arguments for the command'),
  }).strict(),
  OSTypeText: z.object({ 
    text: z.string().min(1).describe('The text to inject via global keyboard events') 
  }).strict(),
  OSKeyPress: z.object({ 
    keys: z.array(z.string().min(1)).min(1).describe('Array of keys to press (e.g. ["Control", "C"])') 
  }).strict(),
  OSMouseClick: z.object({
    x: z.number().int().min(0).max(10000).describe('X coordinate on the screen'),
    y: z.number().int().min(0).max(10000).describe('Y coordinate on the screen'),
    button: z.enum(['left', 'right', 'middle']).default('left').describe('The mouse button to click'),
  }).strict(),
  OSWait: z.object({ 
    ms: z.number().int().nonnegative().default(1000).describe('Execution pause in milliseconds') 
  }).strict(),
  UtilDelay: z.object({ 
    ms: z.number().int().nonnegative().default(500).describe('Artificial delay in milliseconds') 
  }).strict(),
  UtilSetVar: z.object({ 
    name: z.string().min(1).describe('Name of the global variable'), 
    value: z.unknown().describe('Value to assign to the variable') 
  }).strict(),
  UtilAssert: z.object({
    expression: z.string().min(1).describe('JavaScript-like expression to evaluate (should return boolean)'),
    message: z.string().optional().describe('Error message to throw if assertion fails'),
  }).strict(),
  UtilExportData: z.object({
    dataVar: z.string().min(1).default('scraped_data').describe('Variable containing scraped data'),
    filename: z.string().min(1).default('scraped_data').describe('Filename for exported data'),
    format: z.enum(['csv', 'excel', 'xls', 'json']).default('csv').describe('Output file format'),
  }).strict(),
};

