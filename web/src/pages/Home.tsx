import { ArrowRight, ChartLineUp, SlidersHorizontal } from "@phosphor-icons/react";
import { useMemo } from "react";
import { Link } from "react-router";
import { Chart } from "../charts/Chart";
import { week } from "../charts/options";
import { usePalette } from "../charts/theme";
import type { Result } from "../contracts/types";
import { useI18n } from "../i18n";
import { Rich } from "../i18n/Rich";
import { brl, day } from "../lib/format";
import { useScenario } from "../lib/scenario";

function HeroChart({ result }: { result: Result | null }) {
  const { locale, t } = useI18n();
  const palette = usePalette();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- what it builds reads the active language
  const option = useMemo(() => (result ? week(result, palette, true) : null), [result, palette, locale]);
  if (!option) return <div className="chart-placeholder" style={{ height: 300 }} aria-hidden="true" />;
  return <Chart option={option} height={300} label={t.home.heroChart} />;
}

export function Home() {
  const { t: all } = useI18n();
  const t = all.home;
  const scenario = useScenario();
  const result = scenario.state === "ready" ? scenario.result : null;
  const w = result?.detail.week.hora ?? [];
  const best = result?.ranking[0];

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div className="reveal">
            <h1>{t.title}</h1>
            <p className="hero-sub">{t.sub}</p>
            <div className="hero-ctas">
              <Link className="btn btn-secondary" to="/methodology">
                {t.readMethod}
              </Link>
            </div>
          </div>
          <div className="hero-visual reveal reveal-2">
            <div className="hero-visual-caption">
              <span>{t.heroCaption}</span>
              <span className="num">{w.length ? all.common.range(day(w[0]), day(w[w.length - 1])) : ""}</span>
            </div>
            <HeroChart result={result} />
          </div>
        </div>
      </section>

      <section className="paths" aria-label={t.pathsLabel}>
        <div className="wrap">
          <Link className="path-card" to="/results">
            <ChartLineUp size={22} className="path-icon" aria-hidden="true" />
            <h2>{t.resultsCard.title}</h2>
            <p>{t.resultsCard.text}</p>
            {best ? (
              <dl className="path-facts">
                <div>
                  <dt>{all.results.bestSubmarket}</dt>
                  <dd>{best.submarket}</dd>
                </div>
                <div>
                  <dt>{all.results.merchantCeiling}</dt>
                  <dd>{all.results.perYear(brl(best.balanced_year_brl))}</dd>
                </div>
              </dl>
            ) : null}
            <span className="path-cta">
              {t.resultsCard.cta} <ArrowRight size={16} weight="bold" aria-hidden="true" />
            </span>
          </Link>
          <Link className="path-card" to="/run">
            <SlidersHorizontal size={22} className="path-icon" aria-hidden="true" />
            <h2>{t.runCard.title}</h2>
            <p>{t.runCard.text}</p>
            <span className="path-cta">
              {t.runCard.cta} <ArrowRight size={16} weight="bold" aria-hidden="true" />
            </span>
          </Link>
        </div>
      </section>

      <section className="intro">
        <div className="wrap">
          <p>{t.intro1}</p>
          <p>
            <Rich
              text={t.intro2}
              tags={{
                method: (text) => <Link to="/methodology">{text}</Link>,
                run: (text) => <Link to="/run">{text}</Link>,
              }}
            />
          </p>
        </div>
      </section>
    </>
  );
}
