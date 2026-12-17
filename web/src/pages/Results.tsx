import { Info, WarningCircle } from "@phosphor-icons/react";
import { lazy, Suspense } from "react";
import { Link } from "react-router";
import { Dashboard } from "../dashboard/Dashboard";
import { useI18n } from "../i18n";
import { Rich } from "../i18n/Rich";
import { brl, day, num, pct } from "../lib/format";
import { useScenario } from "../lib/scenario";

// The winners' list loads with its own data.
const Winners = lazy(() => import("../auction/Winners"));

export function Results() {
  const { t: all } = useI18n();
  const t = all.results;
  const scenario = useScenario();
  const result = scenario.state === "ready" ? scenario.result : null;
  const best = result?.ranking[0];

  return (
    <div className="page">
      <div className="wrap">
        <div className="page-head">
          <h1>{t.title}</h1>
          <p>{t.lede}</p>
        </div>

        <Suspense fallback={<div className="chart-placeholder" style={{ height: 360, borderRadius: 14, marginTop: 32 }} />}>
          <Winners />
        </Suspense>

        <div className="dash-head">
          <h2>{t.analysisTitle}</h2>
          {result ? <span className="dash-meta">{t.scenarioMeta(day(result.horizon.start), day(result.horizon.end))}</span> : null}
        </div>
        <div className="results-head">
          <p className="section-lede">{t.analysisLede}</p>
          {result ? (
            <dl className="spec">
              <div>
                <dt>{t.horizon}</dt>
                <dd>{t.days(num(result.horizon.days))}</dd>
              </div>
              <div>
                <dt>{t.decisions}</dt>
                <dd>{t.hours(num(result.horizon.hours))}</dd>
              </div>
              <div>
                <dt>{t.battery}</dt>
                <dd>
                  {num(result.battery.power_mw, 0)} MW / {num(result.battery.duration_hours, 0)} h
                </dd>
              </div>
              <div>
                <dt>{t.roundTrip}</dt>
                <dd>{pct(result.battery.round_trip_efficiency, 0)}</dd>
              </div>
              <div>
                <dt>{t.bestSubmarket}</dt>
                <dd>{best?.submarket ?? all.common.na}</dd>
              </div>
              <div>
                <dt>{t.merchantCeiling}</dt>
                <dd>{t.perYear(brl(best?.balanced_year_brl))}</dd>
              </div>
            </dl>
          ) : null}
        </div>

        <section className="dashboard" aria-label={t.title}>
          {scenario.state === "ready" && scenario.example ? (
            <div className="banner" style={{ marginBottom: 20 }}>
              <Info size={18} aria-hidden="true" />
              <span>{t.devExample}</span>
            </div>
          ) : null}
          {scenario.state === "loading" ? (
            <div className="chart-placeholder" style={{ height: 240, borderRadius: 14 }} aria-label={t.loading} />
          ) : scenario.state === "missing" ? (
            <div className="banner error" role="alert">
              <WarningCircle size={18} aria-hidden="true" />
              <span>
                <span className="banner-title">{t.scenarioMissing}</span>
                <Rich text={t.reload} tags={{ run: (text) => <Link to="/run">{text}</Link> }} />
              </span>
            </div>
          ) : (
            <Dashboard result={scenario.result} />
          )}
        </section>
      </div>
    </div>
  );
}
