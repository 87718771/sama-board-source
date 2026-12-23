import { ArrowLeft, ArrowRight, BookOpen, ChevronLeft, RotateCcw, Sparkles, WandSparkles } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { BrandMark } from "../components/BrandMark";
import { publicAssetUrl } from "../lib/publicAssetUrl";
import { toolIcons } from "../components/toolIcons";
import { getGradeById } from "../data/grades";
import { getCommonTools, getToolById, getToolsByGrade, tools } from "../data/tools";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { getToolComponent } from "../tools/registry";
import { NotFoundPage } from "./NotFoundPage";

export function ToolPage() {
  const { gradeId, toolId } = useParams();
  const directTool = !gradeId && toolId
    ? [...tools, ...getCommonTools(toolId === "coordinate-plane" ? 6 : 1)].find((item) => item.id === toolId)
    : undefined;
  const grade = getGradeById(gradeId ?? (directTool ? String(directTool.gradeId) : ""));
  const tool = grade && toolId ? getToolById(grade.id, toolId) ?? directTool : undefined;
  const ToolComponent = tool ? getToolComponent(tool.id) : undefined;

  useDocumentTitle(
    tool && grade ? `${tool.title} | تخته هوشمند ریاضی دبستان` : "صفحه پیدا نشد | تخته هوشمند ریاضی دبستان",
  );

  if (!grade || !tool || !ToolComponent) return <NotFoundPage />;

  const Icon = toolIcons[tool.icon];
  const gradeTools = getToolsByGrade(grade.id);
  const currentIndex = gradeTools.findIndex((item) => item.id === tool.id);
  const previous = gradeTools[currentIndex - 1];
  const next = gradeTools[currentIndex + 1];

  return (
    <div className="tool-workspace-page">
      <header className="tool-workspace-topbar">
        <Link to="/board" className="tool-workspace-brand" aria-label="بازگشت به تخته آزاد"><BrandMark /></Link>
        <div className="tool-workspace-title">
          <span>تخته تعاملی ریاضی</span>
          <strong>{tool.title}</strong>
        </div>
        <span className="tool-workspace-grade">پایه {grade.id} · {tool.skill}</span>
        <Link className="tool-workspace-back" to="/board"><ChevronLeft size={16} /> تخته آزاد</Link>
      </header>

      <main className="tool-workspace-main">
        <section className="tool-workspace-stage" aria-labelledby="tool-workspace-heading">
          <div className="tool-workspace-stagebar">
            <div className="tool-workspace-stagebar__name"><Icon size={19} /><span><strong id="tool-workspace-heading">{tool.title}</strong><small>{tool.description}</small></span></div>
            <div className="tool-workspace-stagebar__actions">
              {previous && <Link to={`/tool/${previous.id}`} aria-label="ابزار قبلی"><ArrowRight size={18} /></Link>}
              <span><WandSparkles size={15} /> ابزار زنده</span>
              {next && <Link to={`/tool/${next.id}`} aria-label="ابزار بعدی"><ArrowLeft size={18} /></Link>}
            </div>
          </div>
          <div className="tool-workspace-canvas">
            <img className="tool-workspace-watermark" src={publicAssetUrl("images/sama-sarvestan-emblem.png")} alt="" aria-hidden="true" />
            <div className="tool-workspace-content"><ToolComponent /></div>
          </div>
        </section>

        <section className="tool-workspace-guide" aria-labelledby="tool-guide-heading">
          <div className="tool-workspace-guide__icon"><BookOpen size={21} /></div>
          <div><h2 id="tool-guide-heading">راهنمای کوتاه</h2><p>{tool.instructions}</p></div>
          <div className="tool-workspace-guide__tip"><Sparkles size={16} /><span>{tool.tip}</span></div>
        </section>

        <nav className="tool-workspace-pager" aria-label="جابه‌جایی بین ابزارها">
          {previous ? <Link to={`/tool/${previous.id}`}><ArrowRight size={16} /><span>ابزار قبلی</span><strong>{previous.title}</strong></Link> : <span />}
          <Link className="tool-workspace-pager__reset" to={`/tool/${tool.id}`}><RotateCcw size={15} /><span>بازنشانی صفحه</span></Link>
          {next ? <Link className="tool-workspace-pager__next" to={`/tool/${next.id}`}><span>ابزار بعدی</span><strong>{next.title}</strong><ArrowLeft size={16} /></Link> : <span />}
        </nav>
      </main>
    </div>
  );
}
