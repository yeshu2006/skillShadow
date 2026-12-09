/**
 * Safe Browser JavaScript Sandbox Runner
 * Runs candidate code and assignment testSuiteCode inside an isolated Web Worker
 * with a strict execution timeout and no access to DOM, window, cookies, or localStorage.
 * Also reports WebContainer cross-origin isolation capability.
 */

export function getSandboxCapabilities() {
  const hasWorkers = typeof Worker !== 'undefined';
  const crossOriginIsolated = typeof window !== 'undefined' && Boolean(window.crossOriginIsolated);

  return {
    webWorkerSupported: hasWorkers,
    webContainersSupported: crossOriginIsolated,
    fallbackNotice: crossOriginIsolated
      ? 'Cross-origin isolation active (WebContainer-capable browser).'
      : 'WebContainers require COOP/COEP cross-origin isolation headers; using isolated Web Worker JS sandbox fallback.',
  };
}

export function runJavaScriptTestsInSandbox({ code, testSuiteCode, timeoutMs = 3000 }) {
  return new Promise((resolve) => {
    if (typeof Worker === 'undefined') {
      return resolve({
        executed: false,
        environment: 'not-executed',
        error: 'Web Workers are not supported in this browser.',
        passed: 0,
        total: 0,
        cases: [],
        logs: [],
      });
    }

    if (!testSuiteCode || !testSuiteCode.trim()) {
      return resolve({
        executed: false,
        environment: 'not-executed',
        error: 'No automated test suite is attached to this assignment.',
        passed: 0,
        total: 0,
        cases: [],
        logs: [],
      });
    }

    const workerSource = `
      self.onmessage = async (event) => {
        const { code, testSuiteCode } = event.data;
        const logs = [];
        const cases = [];
        const fakeConsole = {
          log: (...args) => logs.push(args.map((a) => String(a)).join(' ')),
          warn: (...args) => logs.push('[warn] ' + args.map((a) => String(a)).join(' ')),
          error: (...args) => logs.push('[error] ' + args.map((a) => String(a)).join(' ')),
        };

        const assert = {
          ok(val, msg) {
            if (!val) throw new Error(msg || 'Expected truthy value');
          },
          strictEqual(actual, expected, msg) {
            if (actual !== expected) {
              throw new Error(msg || ('Expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual)));
            }
          },
          deepStrictEqual(actual, expected, msg) {
            if (JSON.stringify(actual) !== JSON.stringify(expected)) {
              throw new Error(msg || ('Expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual)));
            }
          },
        };

        const tests = [];
        function test(name, fn) {
          tests.push({ name, fn });
        }

        try {
          const module = { exports: {} };
          const candidateFn = new Function('module', 'exports', 'console', code);
          candidateFn(module, module.exports, fakeConsole);

          const suiteFn = new Function('module', 'exports', 'test', 'assert', 'console', testSuiteCode);
          suiteFn(module, module.exports, test, assert, fakeConsole);

          for (let i = 0; i < tests.length; i += 1) {
            const t = tests[i];
            const start = Date.now();
            try {
              await t.fn();
              cases.push({
                id: 'tc-' + (i + 1),
                name: t.name,
                passed: true,
                message: 'Passed',
                durationMs: Date.now() - start,
              });
            } catch (err) {
              cases.push({
                id: 'tc-' + (i + 1),
                name: t.name,
                passed: false,
                message: err && err.message ? err.message : String(err),
                durationMs: Date.now() - start,
              });
            }
          }

          const passed = cases.filter((c) => c.passed).length;
          self.postMessage({
            executed: true,
            environment: 'browser-worker',
            passed,
            total: cases.length,
            cases,
            logs,
            error: null,
          });
        } catch (err) {
          self.postMessage({
            executed: true,
            environment: 'browser-worker',
            passed: 0,
            total: tests.length || 1,
            cases: tests.length
              ? tests.map((t, i) => ({
                  id: 'tc-' + (i + 1),
                  name: t.name,
                  passed: false,
                  message: err && err.message ? err.message : String(err),
                  durationMs: 0,
                }))
              : [{ id: 'tc-compile', name: 'Code compilation', passed: false, message: err?.message || String(err), durationMs: 0 }],
            logs,
            error: err && err.message ? err.message : String(err),
          });
        }
      };
    `;

    const blob = new Blob([workerSource], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);

    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        worker.terminate();
        URL.revokeObjectURL(url);
        resolve({
          executed: true,
          environment: 'browser-worker',
          passed: 0,
          total: 1,
          cases: [{ id: 'tc-timeout', name: 'Execution timeout guard', passed: false, message: `Timed out after ${timeoutMs}ms`, durationMs: timeoutMs }],
          logs: [],
          error: `Sandbox execution timed out after ${timeoutMs}ms (possible infinite loop).`,
        });
      }
    }, timeoutMs);

    worker.onmessage = (event) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        worker.terminate();
        URL.revokeObjectURL(url);
        resolve(event.data);
      }
    };

    worker.onerror = (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        worker.terminate();
        URL.revokeObjectURL(url);
        resolve({
          executed: false,
          environment: 'not-executed',
          passed: 0,
          total: 0,
          cases: [],
          logs: [],
          error: err.message || 'Sandbox worker error.',
        });
      }
    };

    worker.postMessage({ code, testSuiteCode });
  });
}
