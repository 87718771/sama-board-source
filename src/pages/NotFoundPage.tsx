import { ArrowRight, Compass, Sparkles, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { BrandMark } from "../components/BrandMark";
import { Footer } from "../components/Footer";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function NotFoundPage() {
  useDocumentTitle("صفحه پیدا نشد | تخته هوشمند ریاضی دبستان");

  return (
    <div className="not-found-page" id="top">
      <header className="not-found-header">
        <div className="container">
          <BrandMark />
        </div>
      </header>

      <main className="not-found-main container">
        <div className="not-found-card">
          <div className="not-found-art" aria-hidden="true">
            <span className="not-found-art__number">۴۰۴</span>
            <span className="not-found-art__board">
              <Compass size={54} strokeWidth={1.7} />
            </span>
            <span className="not-found-art__star">
              <Star size={28} fill="currentColor" />
            </span>
            <span className="not-found-art__plus">+</span>
          </div>
          <p className="eyebrow">
            <Sparkles size={15} aria-hidden="true" />
            این مسیر روی نقشه نیست
          </p>
          <h1>صفحه‌ای که دنبالش بودی پیدا نشد</h1>
          <p>اشکالی ندارد؛ برگرد به تخته آزاد و ابزار موردنیازت را انتخاب کن.</p>
          <Link className="button button--primary" to="/board">
            بازگشت به تخته آزاد
            <span className="button__icon" aria-hidden="true">
              <ArrowRight size={18} strokeWidth={2.4} />
            </span>
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
