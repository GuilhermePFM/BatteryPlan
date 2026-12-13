import { Link } from "react-router";
import { useI18n } from "../i18n";
import { Rich } from "../i18n/Rich";

export function Disclaimer() {
  const t = useI18n().t.disclaimer;
  return (
    <div className="page">
      <div className="wrap">
        <div className="page-head">
          <h1>{t.title}</h1>
          <p>{t.lede}</p>
        </div>
        <div className="prose" style={{ marginTop: 24 }}>
          <h2>{t.estimatesTitle}</h2>
          <p>
            <Rich text={t.estimates} tags={{ method: (text) => <Link to="/methodology">{text}</Link> }} />
          </p>
          <h2>{t.dataTitle}</h2>
          <p>{t.data}</p>
          <h2>{t.warrantyTitle}</h2>
          <p>{t.warranty}</p>
          <h2>{t.liabilityTitle}</h2>
          <p>{t.liability}</p>
          <p>{t.closing}</p>
        </div>
      </div>
    </div>
  );
}
