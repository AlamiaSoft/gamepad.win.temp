import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './arcade-suite/App';
import './arcade-suite/arcade-suite.css';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
