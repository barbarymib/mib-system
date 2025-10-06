import type { AppProps } from 'next/app';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { CacheProvider, EmotionCache } from '@emotion/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { SessionProvider } from 'next-auth/react';
import { Toaster } from 'react-hot-toast';
import { useState } from 'react';
import Head from 'next/head';

import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeContextProvider } from '@/contexts/ThemeContext';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { SocketProvider } from '@/contexts/SocketContext';
import { BillingProvider } from '@/contexts/BillingContext';
import createEmotionCache from '@/utils/createEmotionCache';
import { theme } from '@/styles/theme';
import '@/styles/globals.css';

// Client-side cache, shared for the whole session of the user in the browser.
const clientSideEmotionCache = createEmotionCache();

interface MyAppProps extends AppProps {
  emotionCache?: EmotionCache;
}

export default function MyApp(props: MyAppProps) {
  const { Component, emotionCache = clientSideEmotionCache, pageProps } = props;
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // 1 minute
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <CacheProvider value={emotionCache}>
      <Head>
        <meta name="viewport" content="initial-scale=1, width=device-width" />
        <title>MiB Technology - IT Request Management</title>
        <meta name="description" content="Multi-company IT request and billing management system" />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      
      <SessionProvider session={pageProps.session}>
        <QueryClientProvider client={queryClient}>
          <ThemeContextProvider>
            <ThemeProvider theme={theme}>
              <CssBaseline />
              <LanguageProvider>
                <AuthProvider>
                  <BillingProvider>
                    <SocketProvider>
                      <Component {...pageProps} />
                      <Toaster
                        position="top-right"
                        toastOptions={{
                          duration: 4000,
                          style: {
                            background: '#363636',
                            color: '#fff',
                          },
                        }}
                      />
                    </SocketProvider>
                  </BillingProvider>
                </AuthProvider>
              </LanguageProvider>
            </ThemeProvider>
          </ThemeContextProvider>
          <ReactQueryDevtools initialIsOpen={false} />
        </QueryClientProvider>
      </SessionProvider>
    </CacheProvider>
  );
}