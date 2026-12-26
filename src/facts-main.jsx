import { createRoot, hydrateRoot } from "react-dom/client";
import "./fonts/fonts.css";
import "./styles.css";
import "./facts.css";
import Facts from "./Facts";

const root = document.getElementById("root");
if (root.firstElementChild) hydrateRoot(root, <Facts />);
else createRoot(root).render(<Facts />);
