import { Link } from "react-router-dom";
import { publicAssetUrl } from "../lib/publicAssetUrl";

type BrandMarkProps = {
  compact?: boolean;
  linked?: boolean;
};

function BrandVisual({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`brand-mark ${compact ? "brand-mark--compact" : ""}`}>
      <span className="brand-mark__icon" aria-hidden="true"><img src={publicAssetUrl("images/sama-sarvestan-emblem.png")} alt="" /></span>
      <span className="brand-mark__words">
        <span className="brand-mark__title">تخته هوشمند</span>
        <span className="brand-mark__subtitle">ریاضی دبستان</span>
      </span>
    </span>
  );
}

export function BrandMark({ compact = false, linked = true }: BrandMarkProps) {
  if (!linked) {
    return <BrandVisual compact={compact} />;
  }

  return (
    <Link className="brand-link" to="/" aria-label="تخته هوشمند ریاضی دبستان، بازگشت به صفحه اصلی">
      <BrandVisual compact={compact} />
    </Link>
  );
}
