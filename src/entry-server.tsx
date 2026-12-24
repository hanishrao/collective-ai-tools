import { PassThrough } from 'node:stream';
import { renderToPipeableStream } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import App from './app';
import { AppProviders } from './AppProviders';
import type { PublicData } from './context/PublicDataContext';
// @ts-ignore shared plain-JS module also used by SSR
import { parseLocalePath } from '../ssr/i18n.mjs';
import type { LocaleCode } from './lib/i18n';

export function renderApp(path: string, data: PublicData): Promise<string> {
  const { locale, path: basePath } = parseLocalePath(path.split('?')[0]) as { locale: LocaleCode; path: string };
  const query = path.includes('?') ? `?${path.split('?')[1]}` : '';
  return new Promise((resolve, reject) => {
    const output = new PassThrough();
    let html = '';
    let error: unknown;
    output.on('data', chunk => {
      html += chunk.toString();
    });
    output.on('end', () => {
      clearTimeout(timer);
      if (error) reject(error);
      else resolve(html);
    });
    output.on('error', reject);
    // Wait for lazy route modules before sending HTML; never send a spinner as
    // the server representation of a complete public page.
    const stream = renderToPipeableStream(
      <StaticRouter location={`${locale === 'en' ? '' : `/${locale}`}${basePath}${query}`} basename={locale === 'en' ? undefined : `/${locale}`}>
        <AppProviders snapshot={{ path: basePath, data }} locale={locale}>
          <App />
        </AppProviders>
      </StaticRouter>,
      {
        onAllReady() {
          stream.pipe(output);
        },
        onShellError(cause) {
          clearTimeout(timer);
          reject(cause);
        },
        onError(cause) {
          error = cause;
        },
      }
    );
    const timer = setTimeout(() => {
      stream.abort();
      reject(new Error('React rendering timed out'));
    }, 5000);
  });
}
