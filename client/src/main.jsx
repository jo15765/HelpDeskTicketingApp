import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { MsalProvider } from '@azure/msal-react';
import { PublicClientApplication } from '@azure/msal-browser';
import App from './App';
import './index.css';

const clientId = import.meta.env.VITE_AZURE_CLIENT_ID || '';
const msalInstance = clientId
  ? new PublicClientApplication({
      auth: {
        clientId,
        authority: `https://login.microsoftonline.com/${import.meta.env.VITE_AZURE_TENANT_ID || 'common'}`,
        redirectUri: import.meta.env.VITE_AZURE_REDIRECT_URI || window.location.origin,
      },
      cache: { cacheLocation: 'localStorage' },
    })
  : null;

async function start() {
  if (msalInstance) await msalInstance.initialize();
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <BrowserRouter>
        {msalInstance ? (
          <MsalProvider instance={msalInstance}>
            <App />
          </MsalProvider>
        ) : (
          <App />
        )}
      </BrowserRouter>
    </React.StrictMode>
  );
}

start();
