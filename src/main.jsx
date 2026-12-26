import { createRoot, hydrateRoot } from "react-dom/client";
import "./fonts/fonts.css";
import "./styles.css";
import App from "./App";

const root = document.getElementById("root");
const reel = new URLSearchParams(location.search).get("reel") === "1";
if (reel) {
  document.documentElement.classList.add("reeling");
  root.textContent = "";
  createRoot(root).render(<App reel />);
} else if (root.firstElementChild) {
  hydrateRoot(root, <App />);
} else {
  createRoot(root).render(<App />);
}
