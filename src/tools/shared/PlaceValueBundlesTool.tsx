import { useState } from "react";
import { Layers3, MousePointer2 } from "lucide-react";
import { ResetButton } from "./ToolControls";

type Bundle = { id: string; label: string; value: number; level: number };
const labels = ["هزارتایی", "صدتایی", "دهتایی", "یکی"];

export function PlaceValueBundlesTool() {
  const [bundles, setBundles] = useState<Bundle[]>([{ id: "start", label: "صدتایی", value: 100, level: 1 }]);

  const openBundle = (bundle: Bundle) => {
    if (bundle.level >= 3) return;
    const childLabel = labels[bundle.level + 1];
    setBundles((items) => items.flatMap((item) => item.id === bundle.id
      ? Array.from({ length: 10 }, (_, index) => ({
          id: `${item.id}-${index}`,
          label: childLabel,
          value: item.value / 10,
          level: item.level + 1,
        }))
      : [item]));
  };

  const resetBundles = () => setBundles([{ id: "start", label: "صدتایی", value: 100, level: 1 }]);

  return (
    <div className="tool-workbench bundle-workbench">
      <div className="tool-toolbar">
        <div>
          <strong>بسته‌های ارزش مکانی</strong>
          <span className="toolbar-caption">روی بسته دوبار کلیک کن تا به ۱۰ جزء کوچک‌تر باز شود.</span>
        </div>
        <ResetButton onClick={resetBundles} />
      </div>
      <div className="bundle-board" aria-live="polite">
        {bundles.map((bundle) => (
          <button
            key={bundle.id}
            type="button"
            className={`place-bundle place-bundle--${bundle.level}`}
            onDoubleClick={() => openBundle(bundle)}
            aria-label={`باز کردن بسته ${bundle.label}`}
          >
            <span className="bundle-visual">
              {bundle.level === 1 && <span className="bundle-plate">{Array.from({ length: 100 }, (_, index) => <i key={index} />)}</span>}
              {bundle.level === 2 && <span className="bundle-rods">{Array.from({ length: 10 }, (_, index) => <i key={index} />)}</span>}
              {bundle.level === 3 && <span className="bundle-unit" />}
            </span>
            <b>{bundle.label}</b>
            <small>{bundle.value.toLocaleString("fa-IR")} واحد</small>
          </button>
        ))}
      </div>
      <div className="bundle-status">
        <Layers3 size={18} />
        <span>{bundles.length === 1 ? "یک صدتایی آماده باز شدن است" : `${bundles.length} جزء در تخته ساخته شد`}</span>
        <span className="bundle-status__hint"><MousePointer2 size={15} /> دوبار کلیک</span>
      </div>
    </div>
  );
}
