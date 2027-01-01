// Lightweight runtime polyfills for Smart TV browsers (Tizen, webOS, Android TV) & older WebViews

(function applyBrowserPolyfills() {
  if (typeof globalThis === 'undefined') {
    var rootGlobal: Record<string, unknown> =
      typeof window !== 'undefined'
        ? (window as unknown as Record<string, unknown>)
        : typeof self !== 'undefined'
          ? (self as unknown as Record<string, unknown>)
          : {};
    try {
      rootGlobal.globalThis = rootGlobal;
    } catch {
      // ignore read-only environments
    }
  }

  if (typeof queueMicrotask !== 'function') {
    (globalThis as unknown as { queueMicrotask: (cb: VoidFunction) => void }).queueMicrotask =
      function (cb: VoidFunction) {
        if (typeof Promise === 'function') {
          Promise.resolve()
            .then(cb)
            .catch(function (err) {
              setTimeout(function () {
                throw err;
              }, 0);
            });
        } else {
          setTimeout(cb, 0);
        }
      };
  }

  if (typeof Object.fromEntries !== 'function') {
    Object.fromEntries = function (entries: Iterable<readonly [PropertyKey, unknown]>) {
      var obj: Record<PropertyKey, unknown> = {};
      if (!entries) return obj;
      for (var entry of entries) {
        if (entry && entry.length >= 2) {
          obj[entry[0]] = entry[1];
        }
      }
      return obj;
    } as typeof Object.fromEntries;
  }

  if (typeof Object.hasOwn !== 'function') {
    Object.hasOwn = function (obj: object, prop: PropertyKey) {
      return Object.prototype.hasOwnProperty.call(obj, prop);
    };
  }

  if (typeof String.prototype.replaceAll !== 'function') {
    String.prototype.replaceAll = function (
      this: string,
      searchValue: string | RegExp,
      replaceValue: string | ((substring: string, ...args: unknown[]) => string)
    ) {
      if (searchValue instanceof RegExp) {
        if (!searchValue.global) {
          throw new TypeError('replaceAll must be called with a global RegExp');
        }
        return this.replace(searchValue, replaceValue as string);
      }
      return this.split(String(searchValue)).join(
        typeof replaceValue === 'function' ? replaceValue(String(searchValue)) : String(replaceValue)
      );
    } as typeof String.prototype.replaceAll;
  }

  if (typeof Array.prototype.at !== 'function') {
    Array.prototype.at = function <T>(this: T[], index: number): T | undefined {
      var n = Math.trunc(index) || 0;
      if (n < 0) n += this.length;
      if (n < 0 || n >= this.length) return undefined;
      return this[n];
    };
  }

  if (typeof String.prototype.at !== 'function') {
    String.prototype.at = function (this: string, index: number): string | undefined {
      var n = Math.trunc(index) || 0;
      if (n < 0) n += this.length;
      if (n < 0 || n >= this.length) return undefined;
      return this.charAt(n);
    };
  }

  if (typeof Array.prototype.flat !== 'function') {
    (Array.prototype as unknown as { flat: (depth?: number) => unknown[] }).flat = function (
      this: unknown[],
      depth = 1
    ): unknown[] {
      var result: unknown[] = [];
      var flatten = function (arr: unknown[], d: number) {
        for (var i = 0; i < arr.length; i++) {
          var item = arr[i];
          if (Array.isArray(item) && d > 0) {
            flatten(item, d - 1);
          } else {
            result.push(item);
          }
        }
      };
      flatten(this, depth);
      return result;
    };
  }

  if (typeof Array.prototype.flatMap !== 'function') {
    Array.prototype.flatMap = function <T, U>(
      this: T[],
      callback: (value: T, index: number, array: T[]) => U | ReadonlyArray<U>,
      thisArg?: unknown
    ): U[] {
      return this.map(callback as (value: T, index: number, array: T[]) => U, thisArg).flat(1) as U[];
    } as typeof Array.prototype.flatMap;
  }

  if (typeof Promise !== 'undefined' && typeof Promise.allSettled !== 'function') {
    Promise.allSettled = function <T extends readonly unknown[] | []>(values: T) {
      return Promise.all(
        Array.from(values as Iterable<unknown>).map(function (p) {
          return Promise.resolve(p).then(
            function (value) {
              return { status: 'fulfilled' as const, value };
            },
            function (reason) {
              return { status: 'rejected' as const, reason };
            }
          );
        })
      );
    } as typeof Promise.allSettled;
  }

  if (typeof window !== 'undefined' && typeof window.AbortController === 'undefined') {
    class FallbackAbortController {
      signal = {
        aborted: false,
        onabort: null,
        addEventListener: function () {},
        removeEventListener: function () {},
        dispatchEvent: function () {
          return false;
        },
        throwIfAborted: function () {},
        reason: undefined,
      };
      abort() {
        this.signal.aborted = true;
      }
    }
    (window as unknown as { AbortController: unknown }).AbortController = FallbackAbortController;
  }

  if (typeof window !== 'undefined' && typeof window.URLSearchParams === 'undefined') {
    class FallbackURLSearchParams {
      private map: Record<string, string> = {};
      constructor(init?: string) {
        if (!init) return;
        var clean = init.charAt(0) === '?' ? init.slice(1) : init;
        if (!clean) return;
        var pairs = clean.split('&');
        for (var i = 0; i < pairs.length; i++) {
          var part = pairs[i];
          if (!part) continue;
          var eq = part.indexOf('=');
          var key = eq >= 0 ? part.slice(0, eq) : part;
          var val = eq >= 0 ? part.slice(eq + 1) : '';
          try {
            this.map[decodeURIComponent(key.replace(/\+/g, ' '))] = decodeURIComponent(
              val.replace(/\+/g, ' ')
            );
          } catch {
            this.map[key] = val;
          }
        }
      }
      get(name: string): string | null {
        return Object.prototype.hasOwnProperty.call(this.map, name) ? this.map[name] : null;
      }
      has(name: string): boolean {
        return Object.prototype.hasOwnProperty.call(this.map, name);
      }
    }
    (window as unknown as { URLSearchParams: unknown }).URLSearchParams = FallbackURLSearchParams;
  }

  if (typeof window !== 'undefined') {
    if (typeof window.performance === 'undefined') {
      (window as unknown as { performance: { now: () => number } }).performance = {
        now: function () {
          return Date.now();
        },
      };
    } else if (typeof window.performance.now !== 'function') {
      window.performance.now = function () {
        return Date.now();
      };
    }
  }
})();
