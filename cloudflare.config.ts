import { bindings, defineConfig, defineWorker } from 'cf/config';
import { createWorkersResponseStoreServiceBindingConfig } from '@vinext/cloudflare/cache/config';

const responseStore = await createWorkersResponseStoreServiceBindingConfig({
  worker: {
    name: 'martplaza-response-store',
    compatibilityDate: '2026-11-24',
  },
  bucket: 'martplaza-response-store-cache-bodies',
});

export const responseStoreServiceBinding = responseStore.serviceBindingWorker;

export default defineConfig({
  accountId: '066b309c0855a8a623bf17e2c3903bbd',
  worker: defineWorker({
    ...responseStore.applicationWorker,
    name: 'martplaza',
    entrypoint: 'vinext/server/fetch-handler',
    compatibilityDate: '2026-11-24',
    domains: ['dev.martsplaza.com'],
    assets: {
      htmlHandling: 'none',
      notFoundHandling: 'none',
      runWorkerFirst: ['/*', '!/_next/static/*', '!/*/_next/static/*'],
    },
    env: {
      ...responseStore.applicationWorker.env,
      ASSETS: bindings.assets(),
      API_INTERNAL_URL: bindings.text('https://api-dev.martsplaza.com'),
      SITE_ORIGIN: bindings.text('https://dev.martsplaza.com'),
      PLACES_API_KEY: bindings.secret(),
    },
  }),
});
