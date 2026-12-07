import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import App from "./App";
import "./styles/global.css";

// Dark mode was removed from the product. Clear the preference left behind by
// older builds so no stale theme attribute or saved choice survives.
try {
  window.localStorage.removeItem("dilp.theme.v1");
} catch {
  /* storage can be unavailable */
}
document.documentElement.removeAttribute("data-theme");
document.documentElement.style.colorScheme = "light";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
