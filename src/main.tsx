import { createRoot } from 'react-dom/client';
import App from './App';
import { medidor } from './lib/medir';
import './styles/base.css';
import './styles/shop.css';

medidor();
createRoot(document.getElementById('root')!).render(<App />);
