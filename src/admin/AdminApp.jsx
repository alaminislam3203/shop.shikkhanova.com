'use client';

import React, { useEffect } from 'react';
import { Provider } from 'react-redux';
import { I18nextProvider } from 'react-i18next';
import i18n from './i18n';
import App from './App';
import { store } from './store';
import './index.css';

export default function AdminApp() {
  useEffect(() => {
    document.documentElement.lang = i18n.language?.startsWith('bn') ? 'bn' : 'en';
    return () => {
      document.documentElement.classList.remove('dark');
      document.documentElement.lang = 'en';
    };
  }, []);

  return (
    <div className="admin-root min-h-screen bg-gray-100 dark:bg-[#0b0f14] text-gray-900 dark:text-gray-100">
      <I18nextProvider i18n={i18n}>
        <Provider store={store}>
          <App />
        </Provider>
      </I18nextProvider>
    </div>
  );
}
