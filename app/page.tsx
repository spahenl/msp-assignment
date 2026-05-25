"use client";

import { useState, useMemo, useEffect, useRef } from "react";

// ---- Dummy Data ----
type PlayStyle = "main" | "extra" | "complete";

interface GameData {
  id: string;
  name: string;
  tag: string;
  hours: Record<PlayStyle, number>;
}

const GAMES: GameData[] = [
  { id: "elden", name: "엘든 링 (Elden Ring)", tag: "Action RPG", hours: { main: 60, extra: 100, complete: 130 } },
  { id: "zelda", name: "젤다의 전설: 왕국의 눈물", tag: "Adventure", hours: { main: 60, extra: 110, complete: 240 } },
  { id: "p5r", name: "페르소나 5 더 로열", tag: "JRPG", hours: { main: 100, extra: 125, complete: 150 } },
  { id: "gta5", name: "GTA 5", tag: "Open World", hours: { main: 30, extra: 50, complete: 80 } },
  { id: "cp2077", name: "사이버펀크 2077", tag: "Action RPG", hours: { main: 25, extra: 60, complete: 100 } },
];

const STYLE_LABELS: Record<PlayStyle, string> = {
  main: "메인 스토리",
  extra: "파고들기 (Extra)",
  complete: "100% 컴플리트",
};

interface CheatOption {
  id: string;
  label: string;
  desc: string;
  bonus: number;
}

const CHEAT_OPTIONS: CheatOption[] = [
  { id: "homework", label: "과제를 대충 제출하기", desc: "+2h/일", bonus: 2 },
  { id: "skipclass", label: "자체 휴강하기", desc: "+4h/일", bonus: 4 },
  { id: "nosleep", label: "수면 시간 단축 (각성제 모드)", desc: "+3h/일", bonus: 3 },
  { id: "nodate", label: "모든 약속 취소하기", desc: "+2h/일", bonus: 2 },
];

// ---- Utility ----
function getDaysLeft(dateStr: string): number {
  if (!dateStr) return 0;
  const target = new Date(dateStr + "T00:00:00");
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diff = target.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diff / 86400000));
}

function fmtDate(dateStr: string): string {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00");
  return d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일";
}

// ---- Component ----
export default function Home() {
  const [tab, setTab] = useState(0);
  const tabs = ["상황 입력", "진단 리포트", "게이머의 약속"];

  const [gameIdx, setGameIdx] = useState(0);
  const [style, setStyle] = useState<PlayStyle>("main");
  const [dday, setDday] = useState("");
  const [daily, setDaily] = useState(2);
  const [ddOpen, setDdOpen] = useState(false);
  const ddRef = useRef<HTMLDivElement>(null);

  const [cheats, setCheats] = useState<Record<string, boolean>>({});
  const [pledge, setPledge] = useState("");
  const [toast, setToast] = useState("");
  const [toastOn, setToastOn] = useState(false);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ddRef.current && !ddRef.current.contains(e.target as Node)) {
        setDdOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const game = GAMES[gameIdx];
  const days = useMemo(() => getDaysLeft(dday), [dday]);
  const needed = game.hours[style];

  const cheatBonus = useMemo(
    () => CHEAT_OPTIONS.reduce((s, o) => s + (cheats[o.id] ? o.bonus : 0), 0),
    [cheats]
  );

  const effectiveDaily = daily + cheatBonus;
  const totalHours = days * effectiveDaily;
  const safe = totalHours >= needed;
  const pct = needed > 0 ? Math.min(100, Math.round((totalHours / needed) * 100)) : 0;
  const extraNeeded = days > 0 ? Math.round(((needed - totalHours) / days) * 10) / 10 : 0;
  const dailyTarget = days > 0 ? Math.round((needed / days) * 10) / 10 : needed;

  const todayStr = new Date().toISOString().split("T")[0];

  function showToast(msg: string) {
    setToast(msg);
    setToastOn(true);
    setTimeout(() => setToastOn(false), 2500);
  }

  async function handleShare() {
    const lines = [
      "=== 게이머의 약속 ===",
      "게임: " + game.name,
      "스타일: " + STYLE_LABELS[style],
      "D-Day: " + (dday ? fmtDate(dday) : "미설정"),
      "일일 목표: " + dailyTarget + "시간",
      "다짐: " + (pledge || "(미입력)"),
      "====================="
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      showToast("클립보드에 약속이 복사되었습니다!");
    } catch {
      showToast("성공적으로 저장되었습니다!");
    }
  }

  const barMax = Math.max(totalHours, needed, 1);

  return (
    <div className="min-h-screen bg-[#09090f] text-gray-100">
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(34,197,94,.4) 1px,transparent 1px),linear-gradient(90deg,rgba(34,197,94,.4) 1px,transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      <div className="relative max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <header className="text-center mb-8">
          <p className="text-xs text-gray-600 tracking-[.15em] uppercase mb-2">
            Playtime Calculator for College Gamers
          </p>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-green-400"
            style={{ textShadow: "0 0 30px rgba(34,197,94,.35)" }}>
            {"엔딩 볼 수 있을까?"}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            -- 플레이 타임 계산기 --
          </p>
        </header>

        {/* Tab Nav */}
        <nav className="flex rounded-xl bg-[#111118] border border-gray-800 p-1 mb-6 gap-1">
          {tabs.map((label, i) => (
            <button
              key={label}
              onClick={() => setTab(i)}
              className={
                "flex-1 py-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-all duration-300 " +
                (tab === i
                  ? "bg-green-500/20 text-green-400 shadow-[0_0_12px_rgba(34,197,94,.15)]"
                  : "text-gray-500 hover:text-gray-300 hover:bg-white/[0.03]")
              }
            >
              {"[" + (i + 1) + "] " + label}
            </button>
          ))}
        </nav>

        {/* ===== TAB 0: 상황 입력 ===== */}
        {tab === 0 && (
          <div className="space-y-5">
            {/* Game Select */}
            <Card title={"게임 선택"}>
              <div className="relative" ref={ddRef}>
                <button
                  type="button"
                  onClick={() => setDdOpen(!ddOpen)}
                  className={
                    "w-full flex items-center justify-between px-4 py-3 rounded-xl bg-[#09090f] border transition-colors " +
                    (ddOpen ? "border-green-500/60" : "border-gray-700 hover:border-gray-500")
                  }
                >
                  <span className="font-medium">{game.name}</span>
                  <span className={"text-gray-500 text-xs transition-transform duration-200 " + (ddOpen ? "rotate-180" : "")}>
                    V
                  </span>
                </button>
                {ddOpen && (
                  <ul className="absolute z-50 mt-2 w-full rounded-xl bg-[#161620] border border-gray-700 shadow-2xl overflow-hidden">
                    {GAMES.map((g, i) => (
                      <li key={g.id}>
                        <button
                          type="button"
                          onClick={() => { setGameIdx(i); setDdOpen(false); }}
                          className={
                            "w-full text-left px-4 py-3 text-sm transition-colors " +
                            (i === gameIdx
                              ? "bg-green-500/10 text-green-400"
                              : "hover:bg-white/[0.04] text-gray-300")
                          }
                        >
                          <span className="font-medium">{g.name}</span>
                          <span className="ml-2 text-[11px] text-gray-600">
                            {g.tag} / {g.hours.main}~{g.hours.complete}h
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Card>

            {/* Play Style */}
            <Card title={"플레이 스타일"}>
              <div className="grid gap-2">
                {(["main", "extra", "complete"] as PlayStyle[]).map((key) => (
                  <label
                    key={key}
                    className={
                      "flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer border transition-all duration-200 " +
                      (style === key
                        ? "border-green-500/60 bg-green-500/10 shadow-[0_0_12px_rgba(34,197,94,.08)]"
                        : "border-gray-800 bg-[#09090f] hover:border-gray-600")
                    }
                  >
                    <span
                      className={
                        "w-4 h-4 rounded-full border-2 flex items-center justify-center " +
                        (style === key ? "border-green-400" : "border-gray-600")
                      }
                    >
                      {style === key && <span className="w-2 h-2 rounded-full bg-green-400" />}
                    </span>
                    <span className="text-sm flex-1">{STYLE_LABELS[key]}</span>
                    <span className="text-xs text-gray-500">{game.hours[key]}{"시간"}</span>
                    <input
                      type="radio"
                      name="style"
                      className="sr-only"
                      checked={style === key}
                      onChange={() => setStyle(key)}
                    />
                  </label>
                ))}
              </div>
            </Card>

            {/* D-Day */}
            <Card title={"D-Day (종강일 / 시험일)"}>
              <input
                type="date"
                value={dday}
                min={todayStr}
                onChange={(e) => setDday(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#09090f] border border-gray-700 text-gray-100 focus:outline-none focus:border-green-500/60 transition-all"
                style={{ colorScheme: "dark" }}
              />
              {dday && (
                <p className="mt-2 text-sm text-gray-400">
                  <span className="text-green-400 font-bold">{days}{"일"}</span>{" 남았습니다"} ({fmtDate(dday)})
                </p>
              )}
            </Card>

            {/* Daily Hours */}
            <Card title={"하루 평균 게임 가용 시간"}>
              <p className="text-3xl font-black text-center my-3">
                <span className="text-green-400" style={{ textShadow: "0 0 16px rgba(34,197,94,.35)" }}>
                  {daily}
                </span>
                <span className="text-base font-normal text-gray-500 ml-1">{"시간 / 일"}</span>
              </p>
              <input
                type="range"
                min={0.5}
                max={12}
                step={0.5}
                value={daily}
                onChange={(e) => setDaily(parseFloat(e.target.value))}
                className="w-full h-2 rounded-full appearance-none cursor-pointer bg-gray-800 accent-green-500"
              />
              <div className="flex justify-between text-[11px] text-gray-600 mt-1">
                <span>0.5h</span><span>6h</span><span>12h</span>
              </div>
            </Card>

            {/* CTA */}
            <button
              type="button"
              onClick={() => { if (dday) setTab(1); }}
              disabled={!dday}
              className={
                "w-full py-4 rounded-2xl font-bold text-lg transition-all duration-300 " +
                (dday
                  ? "bg-green-500 hover:bg-green-400 text-black shadow-[0_0_30px_rgba(34,197,94,.25)] active:scale-[0.98]"
                  : "bg-gray-800 text-gray-600 cursor-not-allowed")
              }
            >
              {"진단 받기 >>"}
            </button>
          </div>
        )}

        {/* ===== TAB 1: 진단 리포트 ===== */}
        {tab === 1 && (
          <div className="space-y-5">
            {/* Verdict */}
            <div
              className={
                "rounded-2xl p-6 text-center border-2 transition-colors duration-500 " +
                (safe
                  ? "border-green-500/60 bg-green-500/10 shadow-[0_0_40px_rgba(34,197,94,.08)]"
                  : "border-red-500/60 bg-red-500/10 shadow-[0_0_40px_rgba(239,68,68,.08)]")
              }
            >
              <p className={"text-5xl font-black mb-1 " + (safe ? "text-green-400" : "text-red-400")}>
                {safe ? "SAFE" : "DANGER"}
              </p>
              <p className="text-sm text-gray-300 leading-relaxed mt-2">
                {safe
                  ? "종강 전에 엔딩 가능! 당장 타이틀을 구동하세요."
                  : "학점과 게임 중 하나는 포기해야 합니다. 하루에 " + (extraNeeded > 0 ? extraNeeded : 0) + "시간이 더 필요합니다."}
              </p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "필요 시간", val: needed + "h", color: "text-red-400" },
                { label: "가용 시간", val: totalHours + "h", color: "text-green-400" },
                { label: "남은 일수", val: days + "일", color: "text-cyan-400" },
              ].map((s) => (
                <div key={s.label} className="rounded-xl bg-[#111118] border border-gray-800 p-4 text-center">
                  <p className="text-[10px] text-gray-500 uppercase tracking-wider">{s.label}</p>
                  <p className={"text-2xl font-black mt-1 " + s.color}>{s.val}</p>
                </div>
              ))}
            </div>

            {/* Gauge */}
            <Card title={"진행 게이지"}>
              <div className="flex justify-between text-xs text-gray-400 mb-2">
                <span>{"가용 시간 vs 필요 시간"}</span>
                <span className={"font-bold " + (safe ? "text-green-400" : "text-red-400")}>{pct}%</span>
              </div>
              <div className="w-full h-5 rounded-full bg-gray-800 overflow-hidden relative">
                <div
                  className={
                    "h-full rounded-full transition-all duration-700 ease-out " +
                    (safe
                      ? "bg-gradient-to-r from-green-600 to-green-400"
                      : "bg-gradient-to-r from-red-700 to-red-400")
                  }
                  style={{ width: pct + "%" }}
                />
                <div className="absolute right-0 top-0 h-full w-0.5 bg-yellow-400/60" />
              </div>
              <div className="flex justify-between text-[11px] text-gray-600 mt-1">
                <span>0h</span><span>{needed}h ({"목표"})</span>
              </div>

              <div className="mt-5 space-y-3">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-green-400">{"가용 시간"}</span>
                    <span className="text-gray-400">{totalHours}{"시간"}</span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-gray-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-green-500/80 transition-all duration-700"
                      style={{ width: (barMax > 0 ? (totalHours / barMax) * 100 : 0) + "%" }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-red-400">{"필요 시간"}</span>
                    <span className="text-gray-400">{needed}{"시간"}</span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-gray-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-red-500/80 transition-all duration-700"
                      style={{ width: (barMax > 0 ? (needed / barMax) * 100 : 0) + "%" }}
                    />
                  </div>
                </div>
              </div>
            </Card>

            {/* Cheat Codes */}
            <Card title={"치트키 활성화"}>
              <p className="text-[11px] text-gray-500 mb-3">
                {"체크하면 하루 가용 시간에 보너스가 추가됩니다. 현재 보너스: "}
                <span className="text-yellow-400 font-bold">+{cheatBonus}h/{"일"}</span>
              </p>
              <div className="grid gap-2">
                {CHEAT_OPTIONS.map((opt) => (
                  <label
                    key={opt.id}
                    className={
                      "flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer border transition-all duration-200 " +
                      (cheats[opt.id]
                        ? "border-yellow-500/50 bg-yellow-500/5"
                        : "border-gray-800 bg-[#09090f] hover:border-gray-600")
                    }
                  >
                    <span
                      className={
                        "w-5 h-5 rounded flex items-center justify-center border-2 transition-colors text-xs font-bold " +
                        (cheats[opt.id]
                          ? "border-yellow-400 bg-yellow-400 text-black"
                          : "border-gray-600 text-transparent")
                      }
                    >
                      {cheats[opt.id] ? "V" : ""}
                    </span>
                    <span className="text-sm flex-1">{opt.label}</span>
                    <span className="text-xs text-yellow-400 font-semibold">{opt.desc}</span>
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={!!cheats[opt.id]}
                      onChange={() => setCheats((p) => ({ ...p, [opt.id]: !p[opt.id] }))}
                    />
                  </label>
                ))}
              </div>
            </Card>

            {/* Nav */}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setTab(0)}
                className="flex-1 py-3 rounded-xl border border-gray-700 text-gray-400 hover:text-gray-200 hover:border-gray-500 transition-all text-sm font-semibold"
              >
                {"<< 다시 입력"}
              </button>
              <button
                type="button"
                onClick={() => setTab(2)}
                className="flex-1 py-3 rounded-xl bg-green-500 hover:bg-green-400 text-black font-bold transition-all text-sm"
              >
                {"게이머의 약속 작성 >>"}
              </button>
            </div>
          </div>
        )}

        {/* ===== TAB 2: 게이머의 약속 ===== */}
        {tab === 2 && (
          <div className="space-y-5">
            {/* Ticket */}
            <div className="relative rounded-2xl bg-[#111118] border border-gray-800 overflow-hidden">
              <div className="bg-green-500/10 border-b border-dashed border-green-500/30 px-6 py-4 text-center">
                <p className="text-[11px] text-green-400 uppercase tracking-[.3em] font-bold">
                  Gamer Pledge Ticket
                </p>
                <p className="text-lg font-black text-green-400 mt-1">{"게이머의 약속"}</p>
              </div>

              <div className="px-6 py-5 space-y-4">
                {[
                  { label: "게임", value: game.name },
                  { label: "스타일", value: STYLE_LABELS[style] },
                  { label: "D-DAY", value: dday ? fmtDate(dday) + " (" + days + "일 남음)" : "미설정" },
                  { label: "일일 목표", value: dailyTarget + "시간 / 일" },
                  { label: "총 필요 시간", value: needed + "시간" },
                  { label: "판정", value: safe ? "SAFE - 클리어 가능!" : "DANGER - 각오가 필요합니다" },
                ].map((row) => (
                  <div key={row.label} className="flex justify-between items-start gap-4">
                    <span className="text-[11px] text-gray-500 uppercase tracking-wider whitespace-nowrap pt-0.5">
                      {row.label}
                    </span>
                    <span className="text-sm text-gray-200 text-right font-medium">{row.value}</span>
                  </div>
                ))}

                <div className="border-t border-dashed border-gray-700" />

                <div>
                  <label className="block text-[11px] text-green-400 uppercase tracking-widest mb-2 font-bold">
                    {"나의 다짐 한마디"}
                  </label>
                  <textarea
                    value={pledge}
                    onChange={(e) => setPledge(e.target.value)}
                    placeholder={"예: 종강 전까지 반드시 엔딩을 본다..."}
                    rows={3}
                    className="w-full px-4 py-3 rounded-xl bg-[#09090f] border border-gray-700 text-gray-100 text-sm placeholder:text-gray-600 focus:outline-none focus:border-green-500/60 transition-all resize-none"
                  />
                </div>
              </div>

              <div className="bg-green-500/5 border-t border-dashed border-green-500/30 px-6 py-3 text-center">
                <p className="text-[10px] text-gray-600 tracking-wider">
                  {"#엔딩볼수있을까 #게이머의약속 -- 2026"}
                </p>
              </div>

              {/* Punch holes */}
              <div className="absolute left-0 top-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-[#09090f]" />
              <div className="absolute right-0 top-1/2 translate-x-1/2 w-6 h-6 rounded-full bg-[#09090f]" />
            </div>

            {/* Action */}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setTab(1)}
                className="flex-1 py-3 rounded-xl border border-gray-700 text-gray-400 hover:text-gray-200 hover:border-gray-500 transition-all text-sm font-semibold"
              >
                {"<< 리포트 보기"}
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="flex-1 py-3 rounded-xl bg-green-500 hover:bg-green-400 text-black font-bold transition-all text-sm active:scale-[0.97]"
              >
                {"공유하기 / 저장하기"}
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="mt-12 text-center text-[11px] text-gray-700">
          <p>BUILT WITH VIBE CODING</p>
          <p className="mt-1">{"엔딩 볼 수 있을까?"} 2026</p>
        </footer>
      </div>

      {/* Toast */}
      <div
        className={
          "fixed bottom-6 left-1/2 -translate-x-1/2 z-[999] px-6 py-3 rounded-xl bg-green-500 text-black font-bold text-sm shadow-[0_0_30px_rgba(34,197,94,.3)] transition-all duration-300 " +
          (toastOn ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none")
        }
      >
        {toast}
      </div>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-[#111118] border border-gray-800 p-5">
      <p className="text-xs font-bold text-green-400 uppercase tracking-widest mb-3">{title}</p>
      {children}
    </div>
  );
}
