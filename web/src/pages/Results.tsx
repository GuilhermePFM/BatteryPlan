import { ArrowRight, Info, Scales, WarningCircle } from "@phosphor-icons/react";
import { Link } from "react-router";
import { Dashboard } from "../dashboard/Dashboard";
import { useI18n } from "../i18n";
import { Rich } from "../i18n/Rich";
import { brlShort, day, num, pct } from "../lib/format";
import { useScenario } from "../lib/scenario";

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

        <div className="results-head">
          <div>
            {result ? <p className="dash-meta">{t.scenarioMeta(day(result.horizon.start), day(result.horizon.end))}</p> : null}
            <p className="section-lede">{t.analysisLede}</p>
          </div>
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
                <dd>{t.perYear(brlShort(best?.balanced_year_brl))}</dd>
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

        <Link className="path-card context-card" to="/auction">
          <Scales size={22} className="path-icon" aria-hidden="true" />
          <h2>{t.auctionCard.title}</h2>
          <p>{t.auctionCard.text}</p>
          <span className="path-cta">
            {t.auctionCard.cta} <ArrowRight size={16} weight="bold" aria-hidden="true" />
          </span>
        </Link>
      </div>
    </div>
  );
}
