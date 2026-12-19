import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { NotFoundPage } from "./pages/NotFoundPage";
import { WhiteboardPage } from "./pages/WhiteboardPage";
import { publicAssetUrl } from "./lib/publicAssetUrl";

const ToolPage = lazy(() => import("./pages/ToolPage").then((module) => ({ default: module.ToolPage })));

function ScrollManager() {
  const location = useLocation();

  useEffect(() => {
    if (
      document.activeElement instanceof HTMLElement &&
      document.activeElement.classList.contains("skip-link")
    ) {
      document.activeElement.blur();
    }

    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }

    const targetId = location.hash.replace("#", "");
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [location.pathname, location.hash]);

  return null;
}

export default function App() {
  useEffect(() => {
    document.documentElement.style.setProperty(
      "--sama-emblem-background",
      `url("${publicAssetUrl("images/sama-sarvestan-emblem.png")}")`,
    );

    return () => {
      document.documentElement.style.removeProperty("--sama-emblem-background");
    };
  }, []);

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ScrollManager />
      <Suspense fallback={<div className="whiteboard-loading" role="status">در حال بازکردن صفحه…</div>}>
      <Routes>
        <Route path="/" element={<WhiteboardPage />} />
        <Route path="/board" element={<WhiteboardPage />} />
        <Route path="/samasarv" element={<WhiteboardPage />} />
        <Route path="/grade/:gradeId/tool/:toolId" element={<ToolPage />} />
        <Route path="/tool/:toolId" element={<ToolPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
