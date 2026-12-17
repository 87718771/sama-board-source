import "@fontsource-variable/vazirmatn/index.css";
import "@fontsource/lalezar/arabic.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles/global.css";
import "./styles/grade.css";
import "./styles/tools.css";
import "./styles/tools-shared.css";
import "./styles/whiteboard.css";
import "./styles/geometry-instruments.css";
import "./styles/board-image.css";
import "./styles/cuisenaire-quality.css";
import "./styles/board-quality.css";
import "./styles/clock.css";
import "./styles/whiteboard-instruments-extra.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
