import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { createClient } from "./client.ts";
import "./styles.css";

const root = document.querySelector("#root");
if (!root) throw new Error("Missing #root");

const params = new URLSearchParams(window.location.search);
const { client, sample } = createClient({ live: params.get("api") === "live" });

createRoot(root).render(
  <StrictMode>
    <App client={client} sample={sample} trick={params.get("page") === "trick"} />
  </StrictMode>,
);
