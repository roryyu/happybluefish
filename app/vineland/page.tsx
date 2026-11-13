"use client";

import "./vineland.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DOMAINS,
  OPTIONS,
  TIERS,
  TOTAL_ITEMS,
  buildSummary,
  computeReport,
  type DomainScore,
  type Report,
} from "./data";

/* ============ 常量 ============ */

const STORAGE_KEY = "vineland-answers-v1";
const ADVANCE_MS = 240;
const ANALYZING_MS = 1600;

/** ?demo=1 用的示例作答（约 87 分），只进内存，不写入 localStorage */
const DEMO_ANSWERS: number[] = [
  3, 3, 2, 3, 3, // 独立生活
  3, 2, 3, 3, 2, // 运动出行
  2, 3, 3, 2, 3, // 作业操作
  2, 2, 3, 2, 3, // 交往沟通
  3, 2, 2, 3, 2, // 自我指导
  3, 3, 3, 2, 2, // 社会化
  3, 3, 2, 2, 3, // 进食自理
  3, 2, 3, 3, 3, // 衣着仪表
];

type Phase = "intro" | "quiz" | "analyzing" | "report";

interface FlatQuestion {
  text: string;
  domain: string;
  noInDomain: number;
  noInDomainTotal: number;
}

const QUESTIONS: FlatQuestion[] = DOMAINS.flatMap((d) =>
  d.items.map((text, i) => ({
    text,
    domain: d.name,
    noInDomain: i + 1,
    noInDomainTotal: d.items.length,
  }))
);

/* ============ 工具 ============ */

function blankAnswers(): (number | null)[] {
  return Array.from({ length: TOTAL_ITEMS }, () => null);
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

/* ============ 雷达图 ============ */

const CX = 180;
const CY = 168;
const RADIUS = 100;

function Radar({ scores }: { scores: DomainScore[] }) {
  const angle = (i: number) => ((-90 + i * 45) * Math.PI) / 180;
  const point = (i: number, r: number) =>
    [CX + Math.cos(angle(i)) * r, CY + Math.sin(angle(i)) * r] as const;
  const ring = (r: number) =>
    scores.map((_, i) => point(i, r).join(",")).join(" ");
  const area = scores
    .map((d, i) => point(i, (RADIUS * Math.max(d.score, 2)) / 100).join(","))
    .join(" ");

  return (
    <svg viewBox="0 0 360 340" className="vl-radar" role="img" aria-label="八维社会成熟度雷达图">
      {[0.25, 0.5, 0.75, 1].map((lv) => (
        <polygon key={lv} points={ring(RADIUS * lv)} className="vl-radar-ring" />
      ))}
      {scores.map((_, i) => {
        const [x, y] = point(i, RADIUS);
        return <line key={i} x1={CX} y1={CY} x2={x} y2={y} className="vl-radar-axis" />;
      })}
      <polygon points={area} className="vl-radar-area" />
      {scores.map((d, i) => {
        const [x, y] = point(i, (RADIUS * d.score) / 100);
        const [sx, sy] = point(i, RADIUS + 17);
        const [lx, ly] = point(i, RADIUS + 46);
        const cos = Math.cos(angle(i));
        const anchor = Math.abs(cos) < 0.25 ? "middle" : cos > 0 ? "start" : "end";
        return (
          <g key={d.domain.id}>
            <circle cx={x} cy={y} r={3.6} className="vl-radar-dot" />
            <text x={sx} y={sy} textAnchor={anchor} dominantBaseline="middle" className="vl-radar-score">
              {d.score}
            </text>
            <text x={lx} y={ly} textAnchor={anchor} dominantBaseline="middle" className="vl-radar-label">
              {d.domain.short}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ============ 报告视图 ============ */

const LEVEL_LABEL: Record<DomainScore["level"], string> = {
  high: "优势",
  mid: "稳健",
  low: "待补强",
};

function ReportView({
  report,
  onRestart,
  onCopy,
}: {
  report: Report;
  onRestart: () => void;
  onCopy: () => void;
}) {
  const { tier, strongest, weakest } = report;

  return (
    <div className="vl-report">
      {/* 顶部小栏 */}
      <div className="vl-report-top">
        <span>测评报告</span>
        <div className="vl-report-tools">
          <button type="button" className="vl-icon-btn" onClick={onCopy} aria-label="复制报告摘要">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="9" y="9" width="11" height="11" rx="2" />
              <path d="M15 5H6a2 2 0 0 0-2 2v9" />
            </svg>
          </button>
          <button type="button" className="vl-icon-btn" onClick={onRestart} aria-label="重新测试">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
              <path d="M3 3v5h5" />
            </svg>
          </button>
        </div>
      </div>

      {/* 总分 + 分级 */}
      <section className="vl-card vl-score-card">
        <p className="vl-eyebrow">您的社会成熟度得分</p>
        <p className="vl-score">{report.total}</p>
        <div className="vl-tiers">
          {TIERS.map((t) => (
            <div key={t.id} className={`vl-tier${t.id === tier.id ? " is-active" : ""}`}>
              <span>{t.name}</span>
              <em>({t.range})</em>
            </div>
          ))}
        </div>
      </section>

      {/* 画像 */}
      <section className="vl-card vl-profile">
        <h3 className="vl-profile-title">
          <span aria-hidden="true">📌</span> 核心社会成熟度画像 <em>(已生成)</em>
        </h3>
        <div className="vl-profile-row">
          <span>画像标签</span>
          <b>{tier.profile.tag}</b>
        </div>
        <div className="vl-profile-row">
          <span>主要特征</span>
          <b>{tier.profile.symptom}</b>
        </div>
        <div className="vl-profile-row">
          <span>潜在风险</span>
          <b className="is-risk">{tier.profile.risk}</b>
        </div>
      </section>

      {/* 突出能力 */}
      <section className="vl-card vl-highlight">
        <h3>
          <span aria-hidden="true">🔍</span> 你最先被看见的能力
        </h3>
        <p className="vl-highlight-name">
          {strongest.domain.name}
          <span className="vl-dot">·</span>
          <em>{strongest.score}分</em>
        </p>
        <p className="vl-highlight-desc">{strongest.domain.asStrength}</p>
      </section>

      {/* 补强环节 */}
      <section className="vl-card vl-highlight">
        <h3>
          <span aria-hidden="true">⚠️</span> 你最容易吃亏的环节
        </h3>
        <p className="vl-highlight-name">
          {weakest.domain.name}
          <span className="vl-dot">·</span>
          <em>{weakest.score}分</em>
        </p>
        <p className="vl-highlight-desc">{weakest.domain.asWeakness}</p>
      </section>

      {/* 行动主线 */}
      <section className="vl-card vl-action">
        <h3>
          <span aria-hidden="true">🧭</span> 这一周的行动主线
        </h3>
        <p className="vl-action-tier">{tier.name}</p>
        <p className="vl-action-text">{report.action}</p>
      </section>

      {/* 雷达 */}
      <section className="vl-card vl-radar-card">
        <h3 className="vl-card-title">八维能力雷达</h3>
        <Radar scores={report.domainScores} />
        <p className="vl-radar-note">各维度满分 100，外圈为 100 分</p>
      </section>

      {/* 分数条 */}
      <section className="vl-card vl-bars-card">
        {report.domainScores.map((d, i) => (
          <div className="vl-bar-row" key={d.domain.id}>
            <span className="vl-bar-label">{d.domain.name}</span>
            <span className="vl-bar-track">
              <i
                className="vl-bar-fill"
                style={{
                  width: `${Math.max(d.score, 2)}%`,
                  animationDelay: `${0.15 + i * 0.07}s`,
                }}
              />
            </span>
            <span className="vl-bar-score">{d.score}分</span>
          </div>
        ))}
      </section>

      {/* 维度详解 */}
      <section className="vl-card">
        <h3 className="vl-card-title">维度详解</h3>
        <ul className="vl-dim-list">
          {report.domainScores.map((d) => (
            <li className="vl-dim" key={d.domain.id}>
              <div className="vl-dim-head">
                <span className="vl-dim-name">{d.domain.name}</span>
                <span className={`vl-dim-tag is-${d.level}`}>{LEVEL_LABEL[d.level]}</span>
                <span className="vl-dim-score">{d.score}</span>
              </div>
              <p className="vl-dim-desc">{d.domain.desc}</p>
              <p className={`vl-dim-comment is-${d.level}`}>{d.domain.comments[d.level]}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* 深度解读 */}
      <div className="vl-section">
        <h3 className="vl-section-title">深度解读</h3>
        <div className="vl-section-body">{tier.deep}</div>
      </div>

      {/* 行为模式 */}
      <div className="vl-section">
        <h3 className="vl-section-title">行为模式</h3>
        <div className="vl-section-body">{tier.behavior}</div>
      </div>

      {/* 改进方向 */}
      <div className="vl-section">
        <h3 className="vl-section-title">改进方向</h3>
        <div className="vl-section-body is-green">{tier.improve}</div>
      </div>

      {/* 说明 + 操作 */}
      <p className="vl-disclaimer">
        本测评为《社会化成熟度量表》成人自评改编版，仅用于自我了解，不构成临床诊断。原始量表由
        Edgar A. Doll 于 1935 年编制，中国修订版共 118 项、8 个因子，需由熟悉受评者的知情人评定。
      </p>
      <div className="vl-report-actions">
        <button type="button" className="vl-btn ghost" onClick={onCopy}>
          复制报告摘要
        </button>
        <button type="button" className="vl-btn primary" onClick={onRestart}>
          重新测试
        </button>
      </div>
    </div>
  );
}

/* ============ 页面 ============ */

export default function VinelandPage() {
  const [answers, setAnswers] = useState<(number | null)[]>(blankAnswers);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("intro");
  const [toast, setToast] = useState<string | null>(null);

  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const advancing = useRef(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const answeredCount = answers.filter((a) => a != null).length;
  const isSavedComplete = answeredCount === TOTAL_ITEMS;

  /* ---- 读取本地进度（?demo=1 直接进入示例报告） ---- */
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("demo")) {
      setAnswers(DEMO_ANSWERS);
      setIndex(TOTAL_ITEMS - 1);
      setPhase("report");
      return;
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length !== TOTAL_ITEMS) return;
      const cleaned = parsed.map((v) =>
        typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 3 ? v : null
      );
      setAnswers(cleaned);
      const firstBlank = cleaned.findIndex((v) => v == null);
      setIndex(firstBlank === -1 ? TOTAL_ITEMS - 1 : firstBlank);
    } catch {
      /* 忽略损坏的本地数据 */
    }
  }, []);

  /* ---- 计时器清理 ---- */
  useEffect(
    () => () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    []
  );

  /* ---- 报告生成中 ---- */
  useEffect(() => {
    if (phase !== "analyzing") return;
    const t = setTimeout(() => setPhase("report"), ANALYZING_MS);
    return () => clearTimeout(t);
  }, [phase]);

  /* ---- 阶段切换回到顶部 ---- */
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [phase]);

  useEffect(() => {
    if (phase === "quiz") window.scrollTo({ top: 0 });
  }, [index, phase]);

  const report = useMemo<Report | null>(() => {
    if (phase !== "report") return null;
    return computeReport(answers.map((a) => a ?? 0));
  }, [phase, answers]);

  const persist = useCallback((next: (number | null)[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* 存储不可用时静默降级 */
    }
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 1800);
  }, []);

  /* ---- 选择答案 ---- */
  const selectOption = useCallback(
    (value: number) => {
      if (advancing.current) return;
      const next = [...answers];
      next[index] = value;
      setAnswers(next);
      persist(next);
      advancing.current = true;
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
      advanceTimer.current = setTimeout(() => {
        advancing.current = false;
        if (index >= TOTAL_ITEMS - 1) {
          setPhase("analyzing");
        } else {
          setIndex(index + 1);
        }
      }, ADVANCE_MS);
    },
    [answers, index, persist]
  );

  const goPrev = useCallback(() => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    advancing.current = false;
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  /* ---- 键盘：1-4 选择，← 上一题 ---- */
  useEffect(() => {
    if (phase !== "quiz") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key >= "1" && e.key <= "4") {
        const opt = OPTIONS[Number(e.key) - 1];
        if (opt) selectOption(opt.value);
      } else if (e.key === "ArrowLeft") {
        goPrev();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, selectOption, goPrev]);

  /* ---- 各种进入方式 ---- */
  const startFresh = useCallback(() => {
    const blank = blankAnswers();
    setAnswers(blank);
    setIndex(0);
    setPhase("quiz");
    persist(blank);
  }, [persist]);

  const resume = useCallback(() => {
    const firstBlank = answers.findIndex((a) => a == null);
    setIndex(firstBlank === -1 ? 0 : firstBlank);
    setPhase("quiz");
  }, [answers]);

  const restart = useCallback(() => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    advancing.current = false;
    startFresh();
  }, [startFresh]);

  const handleCopy = useCallback(async () => {
    if (!report) return;
    const ok = await copyText(buildSummary(report));
    showToast(ok ? "已复制报告摘要" : "复制失败，请手动选择文本");
  }, [report, showToast]);

  const current = QUESTIONS[index];
  const selected = answers[index];

  return (
    <main className="vl-page">
      <div className="vl-shell">
        {/* ================= 介绍 ================= */}
        {phase === "intro" && (
          <div className="vl-intro">
            <p className="vl-brand">VINELAND · SOCIAL MATURITY SCALE</p>
            <h1 className="vl-title">社会化成熟度量表</h1>
            <p className="vl-subtitle">成人自评改编版 · 8 个维度 · 40 道题</p>

            <section className="vl-card vl-intro-card">
              <p>
                《社会化成熟度量表》（VSMS）由 Edgar A. Doll 于 1935
                年编制，是国际上第一个标准化的适应行为评定工具，用来衡量一个人在日常自理、出行、做事、沟通与
                社会交往上的成熟程度。
              </p>
            </section>

            <div className="vl-meta">
              <div>
                <b>40</b>
                <span>道题</span>
              </div>
              <div>
                <b>8</b>
                <span>个维度</span>
              </div>
              <div>
                <b>约6</b>
                <span>分钟</span>
              </div>
            </div>

            <div className="vl-intro-actions">
              {answeredCount > 0 && !isSavedComplete && (
                <>
                  <button type="button" className="vl-btn primary" onClick={resume}>
                    继续上次测评 · 第 {Math.min(answeredCount + 1, TOTAL_ITEMS)} 题
                  </button>
                  <button type="button" className="vl-btn ghost" onClick={startFresh}>
                    重新开始
                  </button>
                </>
              )}
              {isSavedComplete && (
                <>
                  <button type="button" className="vl-btn primary" onClick={() => setPhase("report")}>
                    查看上次报告
                  </button>
                  <button type="button" className="vl-btn ghost" onClick={startFresh}>
                    重新测评
                  </button>
                </>
              )}
              {answeredCount === 0 && (
                <button type="button" className="vl-btn primary" onClick={startFresh}>
                  开始测评
                </button>
              )}
            </div>

            <p className="vl-disclaimer">
              结果仅供自我参考，不构成临床诊断。请根据最近半年的真实状态作答，不必选择「应该」的答案。
            </p>
          </div>
        )}

        {/* ================= 答题 ================= */}
        {phase === "quiz" && (
          <div className="vl-quiz">
            <div className="vl-quiz-top">
              <button
                type="button"
                className="vl-icon-btn"
                onClick={() => setPhase("intro")}
                aria-label="返回介绍"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
              <span className="vl-quiz-count">
                第 <b>{index + 1}</b> / {TOTAL_ITEMS} 题
              </span>
              <span className="vl-quiz-domain">{current.domain}</span>
            </div>

            <div className="vl-progress" aria-hidden="true">
              <i style={{ width: `${(answeredCount / TOTAL_ITEMS) * 100}%` }} />
            </div>

            <section className="vl-card vl-question" key={index}>
              <p className="vl-question-tag">
                {current.domain} · {current.noInDomain}/{current.noInDomainTotal}
              </p>
              <h2 className="vl-question-text">{current.text}</h2>
            </section>

            <div className="vl-options">
              {OPTIONS.map((opt) => (
                <button
                  type="button"
                  key={opt.value}
                  className={`vl-option${selected === opt.value ? " is-selected" : ""}`}
                  onClick={() => selectOption(opt.value)}
                >
                  <span className="vl-option-label">{opt.label}</span>
                  <span className="vl-option-hint">{opt.hint}</span>
                </button>
              ))}
            </div>

            <div className="vl-quiz-foot">
              <button type="button" className="vl-prev" onClick={goPrev} disabled={index === 0}>
                ← 上一题
              </button>
              <span className="vl-quiz-tip">选择后自动进入下一题</span>
            </div>
          </div>
        )}

        {/* ================= 生成中 ================= */}
        {phase === "analyzing" && (
          <div className="vl-analyzing">
            <div className="vl-spinner" aria-hidden="true" />
            <p className="vl-analyzing-title">正在生成你的社会成熟度画像</p>
            <p className="vl-analyzing-sub">汇总 8 个维度的作答结果…</p>
          </div>
        )}

        {/* ================= 报告 ================= */}
        {phase === "report" && report && (
          <ReportView report={report} onRestart={restart} onCopy={handleCopy} />
        )}
      </div>

      {toast && <div className="vl-toast">{toast}</div>}
    </main>
  );
}