import { createRoot } from "react-dom/client";
import App from './App.tsx'
import './index.css'
import { initPwa } from './lib/pwa'

// Before React mounts: the browser's install event can fire early.
initPwa();

createRoot(document.getElementById("root")!).render(
  <App />
);