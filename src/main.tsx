import './polyfills.ts';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Qaladze_IPTV runtime error:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleResetAndReload = () => {
    try {
      localStorage.clear();
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            backgroundColor: '#03091E',
            color: '#f8fafc',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              maxWidth: '460px',
              backgroundColor: 'rgba(10, 24, 62, 0.94)',
              border: '1px solid rgba(147, 197, 253, 0.25)',
              borderRadius: '18px',
              padding: '24px',
            }}
          >
            <h1 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '10px' }}>Qaladze_IPTV</h1>
            <p style={{ fontSize: '14px', color: '#cbd5e1', lineHeight: 1.6, marginBottom: '18px' }}>
              هەڵەیەکی چاوەڕواننەکراو لە وێبگەڕەکەدا ڕوویدا. تکایە پەڕەکە نوێ بکەرەوە.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={this.handleReload}
                style={{
                  backgroundColor: '#38bdf8',
                  color: '#03091e',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '10px 18px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                دووبارە هەوڵبدەرەوە
              </button>
              <button
                type="button"
                onClick={this.handleResetAndReload}
                style={{
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  color: '#e2e8f0',
                  border: '1px solid rgba(255,255,255,0.2)',
                  borderRadius: '10px',
                  padding: '10px 16px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                پاککردنەوەی داتا و نوێکردنەوە
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const clearWatchdog = (window as Window & { __qaladzeClearBootWatchdog?: () => void })
  .__qaladzeClearBootWatchdog;
if (typeof clearWatchdog === 'function') {
  clearWatchdog();
}

(function () {
  try {
    var proto = typeof window !== 'undefined' ? window.location.protocol : '';
    var host = typeof window !== 'undefined' ? window.location.hostname : '';
    var isSecure = proto === 'https:' || host === 'localhost' || host === '127.0.0.1';
    if (
      !isSecure ||
      typeof navigator === 'undefined' ||
      !('serviceWorker' in navigator) ||
      typeof navigator.serviceWorker?.register !== 'function'
    ) {
      return;
    }

    var hadController = Boolean(navigator.serviceWorker.controller);
    var refreshing = false;

    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    var activateWaiting = function (reg: ServiceWorkerRegistration) {
      if (reg.waiting) {
        try {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        } catch {
          // ignore
        }
      }
    };

    const existingRegPromise = (
      window as Window & { __qaladzeSwReg?: Promise<ServiceWorkerRegistration> }
    ).__qaladzeSwReg;
    const regPromise =
      existingRegPromise ||
      navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });

    regPromise
      .then(function (reg) {
        activateWaiting(reg);
        if (typeof reg.update === 'function') {
          reg.update().catch(function () {});
        }
        reg.addEventListener('updatefound', function () {
          const newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', function () {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              activateWaiting(reg);
            }
          });
        });
        document.addEventListener('visibilitychange', function () {
          if (document.visibilityState === 'visible' && typeof reg.update === 'function') {
            reg.update().catch(function () {});
          }
        });
      })
      .catch(function () {});
  } catch {
    // ignore unsupported SW environments
  }
})();

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
