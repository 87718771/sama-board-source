import { Heart } from "lucide-react";
import { BrandMark } from "./BrandMark";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__brand">
          <BrandMark compact linked={false} />
          <p>هر پایه، یک دنیای تازه برای کشف ریاضی.</p>
        </div>
        <p className="site-footer__note">
          ساخته‌شده برای کلاس‌های ایران
          <Heart size={14} aria-hidden="true" />
        </p>
      </div>
    </footer>
  );
}
