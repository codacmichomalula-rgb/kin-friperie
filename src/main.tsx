import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AppProvider } from './contexts/AppContext';
import { AuthProvider } from './contexts/AuthContext';
import { MonnaieProvider } from './contexts/MonnaieContext';
import { PanierProvider } from './contexts/PanierContext';
import { ToastProvider } from './contexts/ToastContext';
import './styles/global.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppProvider>
      <AuthProvider>
        <MonnaieProvider>
          <PanierProvider>
            <ToastProvider>
              <BrowserRouter>
                <App />
              </BrowserRouter>
            </ToastProvider>
          </PanierProvider>
        </MonnaieProvider>
      </AuthProvider>
    </AppProvider>
  </React.StrictMode>,
);
