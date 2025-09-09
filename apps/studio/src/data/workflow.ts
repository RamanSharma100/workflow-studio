import { WorkflowSchema, type Workflow } from '@/models/workflow';

export const exampleWorkflow: Workflow = WorkflowSchema.parse({
  id: 'wf_001',
  name: 'Web-OS-Web Demo',
  variables: {},
  steps: [
    {
      id: 's1',
      title: 'Open Browser',
      domain: 'web',
      action: 'open',
      app: 'web',
      position: {
        x: 0,
        y: 0,
      },
      browser: {
        name: 'chrome',
        headless: true,
      },
      config: {},
    },
    {
      id: 's2',
      title: 'Go to Google',
      domain: 'web',
      action: 'navigate',
      app: 'web',
      position: {
        x: 0,
        y: 0,
      },
      browser: {
        name: 'chrome',
        headless: true,
      },
      config: { url: 'https://google.com' },
    },
    {
      id: 's2b',
      title: 'Wait for Google Logo',
      domain: 'web',
      action: 'waitForSelector',
      app: 'web',
      position: {
        x: 0,
        y: 0,
      },
      browser: {
        name: 'chrome',
        headless: true,
      },
      config: { selector: 'svg[aria-label="Google"]', timeoutMs: 15000 },
    },
    {
      id: 's3',
      title: 'Wait Search Box',
      domain: 'web',
      action: 'waitForSelector',
      app: 'web',
      position: {
        x: 0,
        y: 0,
      },
      browser: {
        name: 'chrome',
        headless: true,
      },
      config: { selector: "textarea[title='Search']", timeoutMs: 15000 },
    },
    {
      id: 's3b',
      title: 'Wait Search Button',
      domain: 'web',
      action: 'waitForSelector',
      app: 'web',
      position: {
        x: 0,
        y: 0,
      },
      browser: {
        name: 'chrome',
        headless: true,
      },
      config: { selector: "input[name='btnK']", timeoutMs: 15000 },
    },
    {
      id: 's4',
      title: 'Open VSCode',
      domain: 'os',
      action: 'open',
      app: 'os',
      position: {
        x: 0,
        y: 0,
      },
      browser: {
        name: 'chrome',
        headless: true,
      },
      config: { app: 'code', args: [] },
    },
    {
      id: 's6',
      title: 'Back to Web - Type',
      domain: 'web',
      action: 'type',
      app: 'web',
      position: {
        x: 0,
        y: 0,
      },
      browser: {
        name: 'chrome',
        headless: true,
      },
      config: {
        selector: "textarea[name='q']",
        text: 'rust rpa engine',
        clear: true,
      },
    },
    {
      id: 's7',
      title: 'Click Search',
      domain: 'web',
      action: 'click',
      app: 'web',
      position: {
        x: 0,
        y: 0,
      },
      browser: {
        name: 'chrome',
        headless: true,
      },
      config: { selector: "input[name='btnK']" },
    },
    {
      id: 's8',
      title: 'Screenshot',
      domain: 'web',
      action: 'screenshot',
      app: 'web',
      position: {
        x: 0,
        y: 0,
      },
      browser: {
        name: 'chrome',
        headless: true,
      },
      config: { fullPage: false, saveAs: 'search_result' },
    },
    {
      id: 's9',
      title: 'Close Browser',
      domain: 'web',
      action: 'close',
      app: 'web',
      position: {
        x: 0,
        y: 0,
      },
      browser: {
        name: 'chrome',
        headless: true,
      },
      config: {},
    },
  ],
});
