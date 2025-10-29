const { test, expect } = require('@playwright/test');
const { NextRequest } = require('next/server');

const originalEnv = { ...process.env };

function containsText(node, needle) {
  if (node == null) return false;
  if (typeof node === 'string') return node.includes(needle);
  if (Array.isArray(node)) return node.some((child) => containsText(child, needle));
  if (typeof node === 'object') {
    if ('props' in node && node.props) {
      const { props } = node;
      if (containsText(props.children, needle)) return true;
      return Object.values(props).some((value) => containsText(value, needle));
    }
  }
  return false;
}

function createFetchStub() {
  return test.step('stub fetch', async () => {
    const mock = async (url) => {
      if (url.includes('/api/ember/demand')) {
        return new Response(
          JSON.stringify({ raw: {}, thin: [{ date: '2024-01', demand_twh: 1.1 }, { date: '2024-02', demand_twh: 1.2 }], range: { min: 0.9, max: 1.4 } }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (url.includes('/api/ember/generation')) {
        return new Response(
          JSON.stringify({ raw: {}, thin: [{ date: '2024-01', series: 'Solar', generation_twh: 0.5 }] }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (url.includes('/api/ember/capacity')) {
        return new Response(
          JSON.stringify({ raw: {}, thin: [{ date: '2024-01', series: 'Solar', capacity_gw: 1.2 }] }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({ raw: {}, thin: [] }), { status: 200, headers: { 'content-type': 'application/json' } });
    };
    // @ts-ignore
    global.fetch = mock;
    return mock;
  });
}

test.describe('ember smoke tests', () => {
  test.beforeEach(() => {
    process.env = { ...originalEnv, EMBER_API_KEY: 'playwright-key' };
  });

  test.afterEach(() => {
    process.env = { ...originalEnv };
    // @ts-ignore
    delete global.fetch;
  });

  test('demand route returns thin series', async () => {
    await createFetchStub();
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { GET } = require('../app/api/ember/demand/route');
    const response = await GET(new NextRequest('http://localhost/api/ember/demand'));
    expect(response.status).toBe(200);
    const json = await response.json();
    expect(Array.isArray(json.thin)).toBeTruthy();
  });

  test('overview renders Ember attribution', async () => {
    await createFetchStub();
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { AppShell } = require('../components/layout/AppShell');
    const shell = AppShell({ children: null });
    expect(containsText(shell, 'Data Source: Ember')).toBeTruthy();
  });
});
