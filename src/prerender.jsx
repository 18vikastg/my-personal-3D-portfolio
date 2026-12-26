import { renderToString } from "react-dom/server";
import App from "./App";
import Facts from "./Facts";

export const pages = { "index.html": () => renderToString(<App />), "facts.html": () => renderToString(<Facts />) };
