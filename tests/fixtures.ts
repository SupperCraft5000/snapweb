import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { test as base, expect, type Page } from '@playwright/test';

type Request = { method?: string, params?: any, stream?: string, ok?: boolean };

/// A simulated snapserver of its own for every test
export class MockServer {
  private process: ChildProcess | null = null;
  port = 0;

  constructor(private auth = false) { }

  async start() {
    const child = spawn(process.execPath, ['dev/mock-server.mjs', ...(this.auth ? ['--auth'] : [])], { env: { ...process.env, PORT: String(this.port) }, stdio: ['ignore', 'pipe', 'inherit'] });
    this.process = child;
    const [line] = await once(child.stdout!, 'data');
    this.port = Number(/:(\d+)/.exec(String(line))![1]);
  }

  async stop() {
    const child = this.process;
    this.process = null;
    if (child && child.exitCode === null) {
      child.kill();
      await once(child, 'exit');
    }
  }

  get url() {
    return `ws://127.0.0.1:${this.port}`;
  }

  async log(): Promise<Request[]> {
    return (await fetch(`http://127.0.0.1:${this.port}/log`)).json();
  }

  /// Parameters of all requests for @p method so far
  async requests(method: string) {
    return (await this.log()).filter(request => request.method === method).map(request => request.params);
  }

  /// Change something like another app would do
  async change(method: string, params: object) {
    const socket = new WebSocket(this.url + '/jsonrpc');
    await new Promise(resolve => { socket.onopen = resolve; });
    socket.send(JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }));
    await new Promise(resolve => { socket.onmessage = resolve; });
    socket.close();
  }
}

export const test = base.extend<{ auth: boolean, server: MockServer, page: Page }>({
  auth: [false, { option: true }],
  server: async ({ auth }, provide) => {
    const server = new MockServer(auth);
    await server.start();
    await provide(server);
    await server.stop();
  },
  // a page that knows the address of the server, and must not throw
  page: async ({ page, server }, provide) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(String(error)));
    await page.addInitScript(url => {
      if (!localStorage.getItem('snapserver.host'))
        localStorage.setItem('snapserver.host', url);
    }, server.url);
    await provide(page);
    expect(errors).toEqual([]);
  },
});

export { expect };

export const room = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
export const openView = (page: Page, name: string) => page.getByRole('navigation').getByRole('button', { name }).click();
