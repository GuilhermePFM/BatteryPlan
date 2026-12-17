import { useState, type KeyboardEvent } from "react";
import { useI18n } from "../i18n";

// The diagram's geometry, in the SVG's own units. Texts live in i18n under
// architecture.nodes and architecture.edges, keyed by the same ids.
type NodeId = "cognito" | "site" | "data" | "browser" | "cf" | "api" | "sqs" | "solver" | "dlq" | "dlqh" | "ddb";
type EdgeId = "signin" | "browserCf" | "cfSite" | "cfApi" | "apiSqs" | "sqsSolver" | "solverData" | "apiDdb" | "solverDdb" | "sqsDlq" | "dlqHandler" | "handlerDdb";
type FlowId = "load" | "signin" | "submit" | "solve" | "fail";
type Kind = "AWS" | "GO" | "PYTHON" | "REACT";

const NODE_HEIGHT = 56;

const NODES: Record<NodeId, { x: number; y: number; w: number; h?: number; kind: Kind }> = {
  cognito: { x: 20, y: 40, w: 150, kind: "AWS" },
  site: { x: 220, y: 40, w: 150, kind: "AWS" },
  data: { x: 820, y: 40, w: 150, kind: "AWS" },
  browser: { x: 20, y: 170, w: 150, kind: "REACT" },
  cf: { x: 220, y: 170, w: 150, kind: "AWS" },
  api: { x: 420, y: 170, w: 150, kind: "GO" },
  sqs: { x: 620, y: 170, w: 150, kind: "AWS" },
  solver: { x: 820, y: 170, w: 150, kind: "PYTHON" },
  dlq: { x: 620, y: 290, w: 150, kind: "AWS" },
  dlqh: { x: 800, y: 290, w: 140, kind: "GO" },
  ddb: { x: 420, y: 410, w: 550, h: 50, kind: "AWS" },
};

const EDGES: { id: EdgeId; d: string; label?: [number, number, "start" | "middle" | "end"]; fail?: boolean }[] = [
  { id: "signin", d: "M95 170V96", label: [105, 137, "start"] },
  { id: "browserCf", d: "M170 198H220" },
  { id: "cfSite", d: "M295 170V96", label: [305, 137, "start"] },
  { id: "cfApi", d: "M370 198H420", label: [395, 189, "middle"] },
  { id: "apiSqs", d: "M570 198H620", label: [595, 189, "middle"] },
  { id: "sqsSolver", d: "M770 198H820" },
  { id: "solverData", d: "M895 170V96", label: [905, 137, "start"] },
  { id: "apiDdb", d: "M495 226V410", label: [485, 322, "end"] },
  { id: "solverDdb", d: "M958 226V410", label: [950, 262, "end"] },
  { id: "sqsDlq", d: "M695 226V290", label: [685, 262, "end"], fail: true },
  { id: "dlqHandler", d: "M770 318H800", fail: true },
  { id: "handlerDdb", d: "M870 346V410", label: [860, 383, "end"], fail: true },
];

const FLOWS: Record<FlowId, { nodes: NodeId[]; edges: EdgeId[] }> = {
  load: { nodes: ["browser", "cf", "site"], edges: ["browserCf", "cfSite"] },
  signin: { nodes: ["browser", "cognito"], edges: ["signin"] },
  submit: { nodes: ["browser", "cf", "api", "ddb", "sqs"], edges: ["browserCf", "cfApi", "apiDdb", "apiSqs"] },
  solve: { nodes: ["sqs", "solver", "ddb", "data"], edges: ["sqsSolver", "solverDdb", "solverData"] },
  fail: { nodes: ["sqs", "dlq", "dlqh", "ddb"], edges: ["sqsDlq", "dlqHandler", "handlerDdb"] },
};

const FLOW_ORDER: FlowId[] = ["load", "signin", "submit", "solve", "fail"];

function Diagram({ flow, selected, onSelect }: { flow: FlowId; selected: NodeId; onSelect: (id: NodeId) => void }) {
  const t = useI18n().t.architecture;
  const lit = FLOWS[flow];
  const onKey = (id: NodeId) => (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(id);
    }
  };
  return (
    <svg className="arch-svg lit" viewBox="0 0 990 480" role="group" aria-label={t.diagramLabel}>
      <defs>
        {(["off", "on"] as const).map((state) => (
          <marker key={state} id={`arch-arrow-${state}`} viewBox="0 0 10 10" refX={9} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
            <path d="M0 1L9 5L0 9z" className={`arch-arrow-${state}`} />
          </marker>
        ))}
      </defs>
      <g aria-hidden="true">
        {EDGES.map((edge) => {
          const on = lit.edges.includes(edge.id);
          return (
            <g key={edge.id} className={`arch-edge${edge.fail ? " fail" : ""}${on ? " on" : ""}`}>
              <path d={edge.d} markerEnd={`url(#arch-arrow-${on ? "on" : "off"})`} />
              {edge.label ? (
                <text x={edge.label[0]} y={edge.label[1]} textAnchor={edge.label[2]}>
                  {t.edges[edge.id]}
                </text>
              ) : null}
            </g>
          );
        })}
      </g>
      {(Object.keys(NODES) as NodeId[]).map((id) => {
        const node = NODES[id];
        const text = t.nodes[id];
        const wide = node.h !== undefined;
        const classes = ["arch-node", node.kind.toLowerCase(), lit.nodes.includes(id) ? "on" : "", selected === id ? "sel" : ""];
        return (
          <g
            key={id}
            className={classes.join(" ")}
            transform={`translate(${node.x} ${node.y})`}
            role="button"
            tabIndex={0}
            aria-pressed={selected === id}
            aria-label={`${text.title}, ${text.sub}`}
            onClick={() => onSelect(id)}
            onKeyDown={onKey(id)}
          >
            <rect width={node.w} height={node.h ?? NODE_HEIGHT} rx={8} />
            <text className="k" x={12} y={wide ? 21 : 16}>
              {node.kind}
            </text>
            <text className="t" x={wide ? 60 : 12} y={wide ? 21 : 33}>
              {text.title}
            </text>
            <text className="s" x={wide ? 60 : 12} y={wide ? 38 : 48}>
              {text.sub}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function Architecture() {
  const t = useI18n().t.architecture;
  const [flow, setFlow] = useState<FlowId>("submit");
  const [selected, setSelected] = useState<NodeId>("api");
  const node = t.nodes[selected];
  return (
    <div className="page">
      <div className="wrap">
        <div className="page-head">
          <h1>{t.title}</h1>
          <p>{t.lede}</p>
        </div>

        <div className="segmented arch-flows" role="group" aria-label={t.pathsLabel}>
          {FLOW_ORDER.map((id) => (
            <button key={id} type="button" aria-pressed={flow === id} onClick={() => setFlow(id)}>
              {t.flows[id].label}
            </button>
          ))}
        </div>

        <div className="arch-explore">
          <div className="arch-panel">
            <div className="arch-scroll">
              <Diagram flow={flow} selected={selected} onSelect={setSelected} />
            </div>
            <p className="arch-flow-text" aria-live="polite">
              {t.flows[flow].text}
            </p>
            <div className="arch-cap">
              <span>{t.presigned}</span>
              <span className="arch-legend">
                <span>
                  <svg viewBox="0 0 26 8" aria-hidden="true">
                    <path d="M0 4h26" />
                  </svg>
                  {t.legendRequest}
                </span>
                <span>
                  <svg viewBox="0 0 26 8" aria-hidden="true">
                    <path d="M0 4h26" strokeDasharray="4 4" />
                  </svg>
                  {t.legendFailure}
                </span>
              </span>
            </div>
          </div>
          <aside className="arch-panel arch-inspector" aria-live="polite">
            <span className="arch-kicker">{node.kicker}</span>
            <h2>{node.heading}</h2>
            <p>{node.text}</p>
            <dl>
              {node.facts.map(([term, value]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>

        <section className="arch-why" aria-labelledby="arch-why-title">
          <h2 id="arch-why-title">{t.whyTitle}</h2>
          <div className="arch-why-grid">
            {t.why.map((item) => (
              <div key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
                <span className="arch-fact">{item.fact}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
