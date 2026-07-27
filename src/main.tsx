import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Fuentes autohospedadas. Sustituyen al <link> a Google Fonts del prototipo:
// sin petición a terceros, sin flash de texto sin estilo, y la app sigue
// funcionando offline (que es todo el punto de calcular en cliente).
import '@fontsource/cormorant-garamond/300.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/jost/300.css';
import '@fontsource/jost/400.css';
import '@fontsource/jost/500.css';
import '@fontsource/jost/600.css';

import './styles/global.css';
import { App } from './App';

const container = document.getElementById('root');
if (!container) throw new Error('No se encontró #root en el documento.');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
