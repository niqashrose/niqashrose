import {createRoot} from 'react-dom/client';
import { installSessionFetchInterceptor } from './lib/sessionAuth';
import App from './App.tsx';
import './index.css';

installSessionFetchInterceptor();

createRoot(document.getElementById('root')!).render(<App />);
