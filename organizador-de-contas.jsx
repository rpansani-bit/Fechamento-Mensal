import React, { useState, useEffect, useMemo } from "react";
import {
  Plus,
  Trash2,
  Pencil,
  ChevronLeft,
  ChevronRight,
  X,
  CheckCircle2,
  Clock,
  Wallet,
  LayoutGrid,
  List,
  Settings2,
  Target,
  TrendingUp,
  PiggyBank,
  RefreshCw,
  Bitcoin,
  LineChart,
  AlertTriangle,
  Coins,
  Banknote,
  ArrowDownCircle,
  Download,
  Upload,
  ShieldCheck,
} from "lucide-react";

/* ---------------------------------------------------------
   TOKENS
--------------------------------------------------------- */
const COLORS = {
  paper: "#F4F6F1",
  panel: "#FFFFFF",
  ink: "#1F2B24",
  inkMuted: "#65705F",
  rule: "#DBE0D3",
  ruleStrong: "#C4CBB8",
  paid: "#2F5D8A",
  paidBg: "#E8EFF6",
  pending: "#B0392C",
  pendingBg: "#F7E7E3",
  gold: "#B9862E",
  goldBg: "#F3E9D6",
};

const CATEGORY_PALETTE = [
  "#3E7C74", "#B8863B", "#6B7A3A", "#7A4B6B", "#4A5A73",
  "#A65A3E", "#78706B", "#4E7A5E", "#8A5A7A", "#5A6B8A",
];

const DEFAULT_CATEGORIES = [
  { id: "c1", name: "Roger Dep." },
  { id: "c2", name: "Mitte/Luz" },
  { id: "c3", name: "Mercado" },
  { id: "c4", name: "Tv / Net" },
  { id: "c5", name: "Seguro" },
  { id: "c6", name: "Despesas casa" },
  { id: "c7", name: "Extras" },
].map((c, i) => ({ ...c, color: CATEGORY_PALETTE[i % CATEGORY_PALETTE.length] }));

const INCOME_PALETTE = ["#2F7A4E", "#3E7C74", "#4A5A73", "#6B7A3A", "#B8863B", "#5A6B8A"];

const DEFAULT_INCOME_SOURCES = [
  { id: "i1", name: "Salário" },
  { id: "i2", name: "Freelance" },
  { id: "i3", name: "Reembolso" },
  { id: "i4", name: "Extras" },
].map((s, i) => ({ ...s, color: INCOME_PALETTE[i % INCOME_PALETTE.length] }));

const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];
const WEEKDAYS_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const STORAGE_KEY = "livro-de-contas:data";

const fmtBRL = (n) =>
  (Number(n) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtEUR = (n) =>
  (Number(n) || 0).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtBTC = (n) =>
  (Number(n) || 0).toLocaleString("de-DE", { minimumFractionDigits: 8, maximumFractionDigits: 8 });

const DEFAULT_INVESTMENTS = { goalAmount: 40000, goalYear: 2030, contributions: [], btcTransactions: [] };

const uid = () => Math.random().toString(36).slice(2, 10);

const daysInMonth = (year, month) => new Date(year, month, 0).getDate();

/* ---------------------------------------------------------
   STAMP (signature element)
--------------------------------------------------------- */
function Stamp({ paid, size = "sm" }) {
  const color = paid ? COLORS.paid : COLORS.pending;
  const bg = paid ? COLORS.paidBg : COLORS.pendingBg;
  return (
    <span
      style={{
        display: "inline-flex", alignItems: "center", gap: 4,
        border: `2px dashed ${color}`, color, background: bg, borderRadius: 4,
        padding: size === "sm" ? "2px 8px" : "4px 12px",
        fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700,
        fontSize: size === "sm" ? 10.5 : 12.5, letterSpacing: "0.09em",
        textTransform: "uppercase", transform: "rotate(-2.5deg)", whiteSpace: "nowrap",
      }}
    >
      {paid ? <CheckCircle2 size={size === "sm" ? 12 : 14} /> : <Clock size={size === "sm" ? 12 : 14} />}
      {paid ? "Pago" : "A pagar"}
    </span>
  );
}

/* ---------------------------------------------------------
   APP
--------------------------------------------------------- */
export default function App() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [entries, setEntries] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [investments, setInvestments] = useState(DEFAULT_INVESTMENTS);
  const [incomeSources, setIncomeSources] = useState(DEFAULT_INCOME_SOURCES);
  const [incomeEntries, setIncomeEntries] = useState([]);
  const [recurringBills, setRecurringBills] = useState([]);
  const [recurringIncome, setRecurringIncome] = useState([]);
  const [view, setView] = useState("grid");
  const [mainTab, setMainTab] = useState("contas");

  const now = new Date();
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [tempCategories, setTempCategories] = useState([]);
  const [newCatName, setNewCatName] = useState("");

  const [incomeSourceModalOpen, setIncomeSourceModalOpen] = useState(false);
  const [tempIncomeSources, setTempIncomeSources] = useState([]);
  const [newIncomeSourceName, setNewIncomeSourceName] = useState("");

  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const [incomeEditing, setIncomeEditing] = useState(null);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalDraft, setGoalDraft] = useState({ goalAmount: "", goalYear: "" });

  const [contribModalOpen, setContribModalOpen] = useState(false);
  const [contribEditing, setContribEditing] = useState(null);

  const [analysis, setAnalysis] = useState(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState(null);

  const ANALYSIS_KEY = "livro-de-contas:trade-republic-analysis";

  const [btcPrice, setBtcPrice] = useState(null);
  const [btcPriceLoading, setBtcPriceLoading] = useState(false);
  const [btcPriceError, setBtcPriceError] = useState(null);
  const [btcPriceUpdatedAt, setBtcPriceUpdatedAt] = useState(null);

  const [btcModalOpen, setBtcModalOpen] = useState(false);
  const [btcEditing, setBtcEditing] = useState(null);

  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [importError, setImportError] = useState(null);
  const [importSuccess, setImportSuccess] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await window.storage.get(STORAGE_KEY, false);
        if (res && res.value) {
          const parsed = JSON.parse(res.value);
          if (parsed.entries) setEntries(parsed.entries);
          if (parsed.categories && parsed.categories.length) setCategories(parsed.categories);
          if (parsed.investments) setInvestments({ ...DEFAULT_INVESTMENTS, ...parsed.investments });
          if (parsed.incomeSources && parsed.incomeSources.length) setIncomeSources(parsed.incomeSources);
          if (parsed.incomeEntries) setIncomeEntries(parsed.incomeEntries);
          if (parsed.recurringBills) setRecurringBills(parsed.recurringBills);
          if (parsed.recurringIncome) setRecurringIncome(parsed.recurringIncome);
        }
      } catch (e) {
        // first run, no data yet
      }
      try {
        const analysisRes = await window.storage.get(ANALYSIS_KEY, false);
        if (analysisRes && analysisRes.value) {
          setAnalysis(JSON.parse(analysisRes.value));
        }
      } catch (e) {
        // no cached analysis yet
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const persist = async (nextEntries, nextCategories, nextInvestments, nextIncomeSources, nextIncomeEntries, nextRecurringBills, nextRecurringIncome) => {
    const finalInvestments = nextInvestments || investments;
    const finalIncomeSources = nextIncomeSources || incomeSources;
    const finalIncomeEntries = nextIncomeEntries || incomeEntries;
    const finalRecurringBills = nextRecurringBills || recurringBills;
    const finalRecurringIncome = nextRecurringIncome || recurringIncome;
    setEntries(nextEntries);
    setCategories(nextCategories);
    setInvestments(finalInvestments);
    setIncomeSources(finalIncomeSources);
    setIncomeEntries(finalIncomeEntries);
    setRecurringBills(finalRecurringBills);
    setRecurringIncome(finalRecurringIncome);
    try {
      await window.storage.set(
        STORAGE_KEY,
        JSON.stringify({
          entries: nextEntries,
          categories: nextCategories,
          investments: finalInvestments,
          incomeSources: finalIncomeSources,
          incomeEntries: finalIncomeEntries,
          recurringBills: finalRecurringBills,
          recurringIncome: finalRecurringIncome,
        }),
        false
      );
    } catch (e) {
      setError("Não consegui salvar agora. Suas alterações ficam nesta sessão.");
      setTimeout(() => setError(null), 3500);
    }
  };

  const monthEntries = useMemo(
    () => entries.filter((e) => e.year === cursor.year && e.month === cursor.month).sort((a, b) => a.day - b.day),
    [entries, cursor]
  );

  const totals = useMemo(() => {
    let paid = 0, pending = 0;
    monthEntries.forEach((e) => {
      if (e.status === "pago") paid += Number(e.amount) || 0;
      else pending += Number(e.amount) || 0;
    });
    return { paid, pending, total: paid + pending };
  }, [monthEntries]);

  const byCategory = useMemo(() => {
    const map = {};
    categories.forEach((c) => (map[c.id] = 0));
    monthEntries.forEach((e) => { map[e.categoryId] = (map[e.categoryId] || 0) + (Number(e.amount) || 0); });
    const max = Math.max(1, ...Object.values(map));
    return categories.map((c) => ({ ...c, total: map[c.id] || 0, pct: (map[c.id] || 0) / max }));
  }, [monthEntries, categories]);

  const grid = useMemo(() => {
    const nDays = daysInMonth(cursor.year, cursor.month);
    const rows = [];
    for (let d = 1; d <= nDays; d++) {
      const cells = {};
      let dayTotal = 0;
      categories.forEach((c) => {
        const es = monthEntries.filter((e) => e.day === d && e.categoryId === c.id);
        const total = es.reduce((s, e) => s + (Number(e.amount) || 0), 0);
        const anyPending = es.some((e) => e.status !== "pago");
        dayTotal += total;
        cells[c.id] = { total, hasData: es.length > 0, pending: anyPending, entries: es };
      });
      rows.push({ day: d, cells, dayTotal });
    }
    return rows;
  }, [cursor, categories, monthEntries]);

  const catById = (id) => categories.find((c) => c.id === id);

  const changeMonth = (delta) => {
    setCursor((prev) => {
      let m = prev.month + delta, y = prev.year;
      if (m > 12) { m = 1; y += 1; }
      if (m < 1) { m = 12; y -= 1; }
      return { year: y, month: m };
    });
  };

  const openNew = (prefill) => {
    setEditing({
      id: null,
      day: (prefill && prefill.day) || Math.min(now.getDate(), 28),
      categoryId: (prefill && prefill.categoryId) || categories[0]?.id || "",
      description: "",
      note: "",
      amount: "",
      status: "apagar",
      isFixed: false,
    });
    setModalOpen(true);
  };

  const openEdit = (entry) => {
    setEditing({ ...entry, amount: String(entry.amount), isFixed: !!entry.recurringId });
    setModalOpen(true);
  };

  const openCell = (day, categoryId, cellEntries) => {
    if (cellEntries.length >= 1) {
      openEdit(cellEntries[0]);
    } else {
      openNew({ day, categoryId });
    }
  };

  const saveEntry = () => {
    if (!editing.categoryId || !editing.amount || !editing.day) return;
    const day = Math.max(1, Math.min(31, Number(editing.day)));
    const amount = Number(String(editing.amount).replace(",", "."));

    let nextRecurring = recurringBills;
    let recurringId = editing.recurringId || null;

    if (editing.isFixed) {
      if (recurringId) {
        nextRecurring = recurringBills.map((rb) =>
          rb.id === recurringId ? { ...rb, categoryId: editing.categoryId, day, amount, description: editing.description, note: editing.note } : rb
        );
      } else {
        recurringId = uid();
        nextRecurring = [
          ...recurringBills,
          { id: recurringId, categoryId: editing.categoryId, day, amount, description: editing.description, note: editing.note, startYear: cursor.year, startMonth: cursor.month },
        ];
      }
    } else if (recurringId) {
      nextRecurring = recurringBills.filter((rb) => rb.id !== recurringId);
      recurringId = null;
    }

    if (editing.id) {
      const next = entries.map((e) =>
        e.id === editing.id ? { ...e, day, categoryId: editing.categoryId, description: editing.description, note: editing.note, amount, status: editing.status, recurringId } : e
      );
      persist(next, categories, investments, incomeSources, incomeEntries, nextRecurring, recurringIncome);
    } else {
      const newEntry = { id: uid(), year: cursor.year, month: cursor.month, day, categoryId: editing.categoryId, description: editing.description, note: editing.note, amount, status: editing.status, recurringId };
      persist([...entries, newEntry], categories, investments, incomeSources, incomeEntries, nextRecurring, recurringIncome);
    }
    setModalOpen(false);
    setEditing(null);
  };

  const removeEntry = (id) => {
    persist(entries.filter((e) => e.id !== id), categories);
    setModalOpen(false);
    setEditing(null);
  };

  const toggleStatus = (entry) => {
    const next = entries.map((e) => (e.id === entry.id ? { ...e, status: e.status === "pago" ? "apagar" : "pago" } : e));
    persist(next, categories);
  };

  const weekdayFor = (day) => WEEKDAYS_SHORT[new Date(cursor.year, cursor.month - 1, day).getDay()];

  // ---- recurring (fixed) bills & income: auto-generate for the viewed month ----
  useEffect(() => {
    if (loading) return;
    const inScope = (startYear, startMonth) =>
      cursor.year > startYear || (cursor.year === startYear && cursor.month >= startMonth);

    let entriesChanged = false;
    const nextEntries = [...entries];
    recurringBills.forEach((rb) => {
      if (!inScope(rb.startYear, rb.startMonth)) return;
      const exists = nextEntries.some((e) => e.recurringId === rb.id && e.year === cursor.year && e.month === cursor.month);
      if (!exists) {
        nextEntries.push({
          id: uid(), year: cursor.year, month: cursor.month, day: rb.day,
          categoryId: rb.categoryId, description: rb.description, note: rb.note || "",
          amount: rb.amount, status: "apagar", recurringId: rb.id,
        });
        entriesChanged = true;
      }
    });

    let incomeChanged = false;
    const nextIncome = [...incomeEntries];
    recurringIncome.forEach((ri) => {
      if (!inScope(ri.startYear, ri.startMonth)) return;
      const exists = nextIncome.some((e) => e.recurringId === ri.id && e.year === cursor.year && e.month === cursor.month);
      if (!exists) {
        nextIncome.push({
          id: uid(), year: cursor.year, month: cursor.month, day: ri.day,
          sourceId: ri.sourceId, description: ri.description, amount: ri.amount, recurringId: ri.id,
        });
        incomeChanged = true;
      }
    });

    if (entriesChanged || incomeChanged) {
      persist(
        entriesChanged ? nextEntries : entries,
        categories,
        investments,
        incomeSources,
        incomeChanged ? nextIncome : incomeEntries,
        recurringBills,
        recurringIncome
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursor.year, cursor.month, recurringBills, recurringIncome, loading]);

  // ---- category management ----
  const openCategoryManager = () => {
    setTempCategories(categories.map((c) => ({ ...c })));
    setNewCatName("");
    setCategoryModalOpen(true);
  };

  const renameTempCategory = (id, name) => {
    setTempCategories((prev) => prev.map((c) => (c.id === id ? { ...c, name } : c)));
  };

  const removeTempCategory = (id) => {
    const inUse = entries.some((e) => e.categoryId === id);
    if (inUse) {
      setError("Essa categoria tem lançamentos e não pode ser removida. Você pode só renomear.");
      setTimeout(() => setError(null), 4000);
      return;
    }
    setTempCategories((prev) => prev.filter((c) => c.id !== id));
  };

  const addTempCategory = () => {
    if (!newCatName.trim()) return;
    const color = CATEGORY_PALETTE[tempCategories.length % CATEGORY_PALETTE.length];
    setTempCategories((prev) => [...prev, { id: uid(), name: newCatName.trim(), color }]);
    setNewCatName("");
  };

  const saveCategoryManager = () => {
    const cleaned = tempCategories.filter((c) => c.name.trim().length > 0);
    persist(entries, cleaned, investments);
    setCategoryModalOpen(false);
  };

  // ---- income (recebidos) ----
  const monthIncome = useMemo(
    () => incomeEntries.filter((e) => e.year === cursor.year && e.month === cursor.month).sort((a, b) => a.day - b.day),
    [incomeEntries, cursor]
  );

  const incomeTotal = useMemo(() => monthIncome.reduce((s, e) => s + (Number(e.amount) || 0), 0), [monthIncome]);

  const saldoDisponivel = incomeTotal - totals.paid;
  const saldoMesAtual = incomeTotal - totals.paid - totals.pending;

  const saldoAnterior = useMemo(() => {
    const monthKey = (y, m) => y * 12 + m;
    const cursorKey = monthKey(cursor.year, cursor.month);

    const allKeys = new Set();
    entries.forEach((e) => allKeys.add(monthKey(e.year, e.month)));
    incomeEntries.forEach((e) => allKeys.add(monthKey(e.year, e.month)));
    allKeys.delete(cursorKey);
    if (allKeys.size === 0) return 0;

    const pastKeys = [...allKeys].filter((k) => k < cursorKey);
    if (pastKeys.length === 0) return 0;
    const minKey = Math.min(...pastKeys);

    let carry = 0;
    for (let k = minKey; k < cursorKey; k++) {
      const y = Math.floor((k - 1) / 12);
      const m = ((k - 1) % 12) + 1;
      const incM = incomeEntries.filter((e) => e.year === y && e.month === m).reduce((s, e) => s + (Number(e.amount) || 0), 0);
      const expM = entries.filter((e) => e.year === y && e.month === m).reduce((s, e) => s + (Number(e.amount) || 0), 0);
      carry += incM - expM;
    }
    return carry;
  }, [entries, incomeEntries, cursor]);

  const saldoAposPagarTudo = saldoMesAtual + saldoAnterior;

  const incomeBySource = useMemo(() => {
    const map = {};
    incomeSources.forEach((s) => (map[s.id] = 0));
    monthIncome.forEach((e) => { map[e.sourceId] = (map[e.sourceId] || 0) + (Number(e.amount) || 0); });
    const max = Math.max(1, ...Object.values(map));
    return incomeSources.map((s) => ({ ...s, total: map[s.id] || 0, pct: (map[s.id] || 0) / max }));
  }, [monthIncome, incomeSources]);

  const sourceById = (id) => incomeSources.find((s) => s.id === id);

  const openIncomeSourceManager = () => {
    setTempIncomeSources(incomeSources.map((s) => ({ ...s })));
    setNewIncomeSourceName("");
    setIncomeSourceModalOpen(true);
  };

  const renameTempIncomeSource = (id, name) => {
    setTempIncomeSources((prev) => prev.map((s) => (s.id === id ? { ...s, name } : s)));
  };

  const removeTempIncomeSource = (id) => {
    const inUse = incomeEntries.some((e) => e.sourceId === id);
    if (inUse) {
      setError("Essa fonte tem lançamentos e não pode ser removida. Você pode só renomear.");
      setTimeout(() => setError(null), 4000);
      return;
    }
    setTempIncomeSources((prev) => prev.filter((s) => s.id !== id));
  };

  const addTempIncomeSource = () => {
    if (!newIncomeSourceName.trim()) return;
    const color = INCOME_PALETTE[tempIncomeSources.length % INCOME_PALETTE.length];
    setTempIncomeSources((prev) => [...prev, { id: uid(), name: newIncomeSourceName.trim(), color }]);
    setNewIncomeSourceName("");
  };

  const saveIncomeSourceManager = () => {
    const cleaned = tempIncomeSources.filter((s) => s.name.trim().length > 0);
    persist(entries, categories, investments, cleaned, incomeEntries);
    setIncomeSourceModalOpen(false);
  };

  const openNewIncome = () => {
    setIncomeEditing({
      id: null,
      day: Math.min(now.getDate(), 28),
      sourceId: incomeSources[0]?.id || "",
      description: "",
      amount: "",
      isFixed: false,
    });
    setIncomeModalOpen(true);
  };

  const openEditIncome = (entry) => {
    setIncomeEditing({ ...entry, amount: String(entry.amount), isFixed: !!entry.recurringId });
    setIncomeModalOpen(true);
  };

  const saveIncome = () => {
    if (!incomeEditing.sourceId || !incomeEditing.amount || !incomeEditing.day) return;
    const day = Math.max(1, Math.min(31, Number(incomeEditing.day)));
    const amount = Number(String(incomeEditing.amount).replace(",", "."));

    let nextRecurringInc = recurringIncome;
    let recurringId = incomeEditing.recurringId || null;

    if (incomeEditing.isFixed) {
      if (recurringId) {
        nextRecurringInc = recurringIncome.map((ri) =>
          ri.id === recurringId ? { ...ri, sourceId: incomeEditing.sourceId, day, amount, description: incomeEditing.description } : ri
        );
      } else {
        recurringId = uid();
        nextRecurringInc = [
          ...recurringIncome,
          { id: recurringId, sourceId: incomeEditing.sourceId, day, amount, description: incomeEditing.description, startYear: cursor.year, startMonth: cursor.month },
        ];
      }
    } else if (recurringId) {
      nextRecurringInc = recurringIncome.filter((ri) => ri.id !== recurringId);
      recurringId = null;
    }

    let next;
    if (incomeEditing.id) {
      next = incomeEntries.map((e) =>
        e.id === incomeEditing.id ? { ...e, day, sourceId: incomeEditing.sourceId, description: incomeEditing.description, amount, recurringId } : e
      );
    } else {
      next = [...incomeEntries, { id: uid(), year: cursor.year, month: cursor.month, day, sourceId: incomeEditing.sourceId, description: incomeEditing.description, amount, recurringId }];
    }
    persist(entries, categories, investments, incomeSources, next, recurringBills, nextRecurringInc);
    setIncomeModalOpen(false);
    setIncomeEditing(null);
  };

  const removeIncome = (id) => {
    persist(entries, categories, investments, incomeSources, incomeEntries.filter((e) => e.id !== id));
    setIncomeModalOpen(false);
    setIncomeEditing(null);
  };

  // ---- investments ----
  const totalAccumulated = useMemo(() => {
    const fromContributions = investments.contributions.reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const fromBtc = (investments.btcTransactions || []).reduce((s, t) => s + (Number(t.eurAmount) || 0), 0);
    return fromContributions + fromBtc;
  }, [investments]);
  const investProgressPct = Math.min(100, (totalAccumulated / (investments.goalAmount || 1)) * 100);
  const investRemaining = Math.max(0, investments.goalAmount - totalAccumulated);
  const monthsRemaining = Math.max(
    1,
    Math.round(((new Date(investments.goalYear, 11, 31)).getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 30.44))
  );
  const neededPerMonth = investRemaining / monthsRemaining;

  const openGoalModal = () => {
    setGoalDraft({ goalAmount: String(investments.goalAmount), goalYear: String(investments.goalYear) });
    setGoalModalOpen(true);
  };

  const saveGoal = () => {
    const nextInv = {
      ...investments,
      goalAmount: Number(String(goalDraft.goalAmount).replace(",", ".")) || investments.goalAmount,
      goalYear: Number(goalDraft.goalYear) || investments.goalYear,
    };
    persist(entries, categories, nextInv);
    setGoalModalOpen(false);
  };

  const openNewContribution = () => {
    setContribEditing({ id: null, date: now.toISOString().slice(0, 10), amount: "", note: "" });
    setContribModalOpen(true);
  };

  const openEditContribution = (c) => {
    setContribEditing({ ...c, amount: String(c.amount) });
    setContribModalOpen(true);
  };

  const saveContribution = () => {
    if (!contribEditing.amount || !contribEditing.date) return;
    const amount = Number(String(contribEditing.amount).replace(",", "."));
    let nextContribs;
    if (contribEditing.id) {
      nextContribs = investments.contributions.map((c) =>
        c.id === contribEditing.id ? { ...c, date: contribEditing.date, amount, note: contribEditing.note } : c
      );
    } else {
      nextContribs = [...investments.contributions, { id: uid(), date: contribEditing.date, amount, note: contribEditing.note }];
    }
    persist(entries, categories, { ...investments, contributions: nextContribs });
    setContribModalOpen(false);
    setContribEditing(null);
  };

  const removeContribution = (id) => {
    persist(entries, categories, { ...investments, contributions: investments.contributions.filter((c) => c.id !== id) });
    setContribModalOpen(false);
    setContribEditing(null);
  };

  // ---- BTC price + transactions ----
  const fetchBtcPrice = async () => {
    setBtcPriceLoading(true);
    setBtcPriceError(null);
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 300,
          messages: [
            {
              role: "user",
              content:
                'Pesquise na web e me diga o preço atual do Bitcoin (BTC) em euros (EUR) agora. Responda ESTRITAMENTE em JSON válido, sem markdown, sem texto antes ou depois, neste formato exato: {"precoEUR": 12345.67}. Use apenas o número, sem símbolo de moeda, sem separador de milhar (use ponto para decimais).',
            },
          ],
          tools: [{ type: "web_search_20250305", name: "web_search" }],
        }),
      });

      if (!response.ok) {
        let detail = "";
        try {
          const errBody = await response.json();
          detail = errBody?.error?.message || JSON.stringify(errBody);
        } catch (_) {
          detail = await response.text().catch(() => "");
        }
        throw new Error(`HTTP ${response.status}: ${detail}`);
      }

      const data = await response.json();
      const text = (data.content || [])
        .map((item) => (item.type === "text" ? item.text : ""))
        .filter(Boolean)
        .join("\n");

      if (!text.trim()) {
        throw new Error("A resposta veio vazia.");
      }

      let clean = text.replace(/```json|```/g, "").trim();
      let parsed;
      try {
        parsed = JSON.parse(clean);
      } catch (parseErr) {
        const match = clean.match(/\{[\s\S]*\}/);
        if (match) {
          parsed = JSON.parse(match[0]);
        } else {
          throw new Error("Não consegui interpretar o preço retornado: " + parseErr.message);
        }
      }

      const price = Number(parsed.precoEUR);
      if (!price || isNaN(price)) throw new Error("Preço inválido retornado pela busca.");

      setBtcPrice(price);
      setBtcPriceUpdatedAt(new Date());
    } catch (e) {
      console.error("Erro ao buscar preço do BTC:", e);
      setBtcPriceError(`Não consegui buscar o preço do BTC agora. Detalhe: ${e.message || e}`);
    } finally {
      setBtcPriceLoading(false);
    }
  };

  useEffect(() => {
    if (mainTab === "investimentos" && btcPrice === null && !btcPriceLoading) {
      fetchBtcPrice();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mainTab]);

  const btcTransactions = investments.btcTransactions || [];

  const btcTotals = useMemo(() => {
    let totalEUR = 0, totalBTC = 0;
    btcTransactions.forEach((t) => {
      totalEUR += Number(t.eurAmount) || 0;
      totalBTC += Number(t.btcAmount) || 0;
    });
    return { totalEUR, totalBTC, currentValueEUR: btcPrice ? totalBTC * btcPrice : null };
  }, [btcTransactions, btcPrice]);

  const openNewBtcTx = () => {
    setBtcEditing({ id: null, date: now.toISOString().slice(0, 10), mode: "btc", eurAmount: "", btcAmount: "", note: "" });
    setBtcModalOpen(true);
  };

  const openEditBtcTx = (t) => {
    setBtcEditing({ ...t, mode: t.mode || "eur", eurAmount: String(t.eurAmount), btcAmount: String(t.btcAmount) });
    setBtcModalOpen(true);
  };

  const saveBtcTx = () => {
    const priceUsed = btcPrice;
    if (!priceUsed) {
      setBtcPriceError("Ainda não tenho o preço do BTC de hoje. Toque em atualizar e tente de novo.");
      return;
    }
    let eurAmount, btcAmount;
    if (btcEditing.mode === "btc") {
      if (!btcEditing.btcAmount || !btcEditing.date) return;
      btcAmount = Number(String(btcEditing.btcAmount).replace(",", "."));
      eurAmount = btcAmount * priceUsed;
    } else {
      if (!btcEditing.eurAmount || !btcEditing.date) return;
      eurAmount = Number(String(btcEditing.eurAmount).replace(",", "."));
      btcAmount = eurAmount / priceUsed;
    }
    let nextTxs;
    if (btcEditing.id) {
      nextTxs = btcTransactions.map((t) =>
        t.id === btcEditing.id ? { ...t, date: btcEditing.date, eurAmount, btcAmount, priceEUR: priceUsed, mode: btcEditing.mode, note: btcEditing.note } : t
      );
    } else {
      nextTxs = [...btcTransactions, { id: uid(), date: btcEditing.date, eurAmount, btcAmount, priceEUR: priceUsed, mode: btcEditing.mode, note: btcEditing.note }];
    }
    persist(entries, categories, { ...investments, btcTransactions: nextTxs });
    setBtcModalOpen(false);
    setBtcEditing(null);
  };

  const removeBtcTx = (id) => {
    persist(entries, categories, { ...investments, btcTransactions: btcTransactions.filter((t) => t.id !== id) });
    setBtcModalOpen(false);
    setBtcEditing(null);
  };

  // ---- Trade Republic monthly analysis (calls Claude API with web search) ----
  const generateAnalysis = async () => {
    setAnalysisLoading(true);
    setAnalysisError(null);
    const monthLabel = `${MONTHS[now.getMonth()]} de ${now.getFullYear()}`;
    const prompt = `Você é um analista financeiro. Pesquise informações atuais e responda com as melhores opções de investimento disponíveis numa corretora europeia como a Trade Republic, considerando o retorno acumulado aproximado dos ÚLTIMOS 3 ANOS, em três categorias: ETFs (UCITS), Bitcoin (BTC) e ações individuais.

Responda ESTRITAMENTE em JSON válido, sem markdown, sem texto antes ou depois, seguindo exatamente este formato:
{
  "geradoEm": "${monthLabel}",
  "etfs": [
    {"nome": "string", "ticker": "string", "retorno3anos": "string ex: +50%", "comentario": "string curto, até 20 palavras"}
  ],
  "btc": {"precoAtual": "string ex: US$ 62.700", "retorno3anos": "string ex: +110%", "comentario": "string curto, até 25 palavras sobre volatilidade recente"},
  "acoes": [
    {"nome": "string", "ticker": "string", "retorno3anos": "string", "comentario": "string curto, até 20 palavras"}
  ],
  "aviso": "frase curta lembrando que não é conselho financeiro e retorno passado não garante retorno futuro"
}
Inclua exatamente 3 itens em "etfs" e 3 itens em "acoes". Use dados reais e o mais recentes possível.`;

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1500,
          messages: [{ role: "user", content: prompt }],
          tools: [{ type: "web_search_20250305", name: "web_search" }],
        }),
      });

      if (!response.ok) {
        let detail = "";
        try {
          const errBody = await response.json();
          detail = errBody?.error?.message || JSON.stringify(errBody);
        } catch (_) {
          detail = await response.text().catch(() => "");
        }
        throw new Error(`HTTP ${response.status}: ${detail}`);
      }

      const data = await response.json();
      const text = (data.content || [])
        .map((item) => (item.type === "text" ? item.text : ""))
        .filter(Boolean)
        .join("\n");

      if (!text.trim()) {
        throw new Error("A resposta veio vazia (sem bloco de texto no retorno da API).");
      }

      let clean = text.replace(/```json|```/g, "").trim();
      let parsed;
      try {
        parsed = JSON.parse(clean);
      } catch (parseErr) {
        const match = clean.match(/\{[\s\S]*\}/);
        if (match) {
          parsed = JSON.parse(match[0]);
        } else {
          throw new Error("Não consegui interpretar o JSON retornado: " + parseErr.message);
        }
      }

      const withMeta = { ...parsed, _fetchedAt: new Date().toISOString() };
      setAnalysis(withMeta);
      try {
        await window.storage.set(ANALYSIS_KEY, JSON.stringify(withMeta), false);
      } catch (e) {
        // non-fatal: analysis still shown this session
      }
    } catch (e) {
      console.error("Erro ao gerar análise:", e);
      setAnalysisError(`Não consegui buscar a análise agora. Detalhe: ${e.message || e}`);
    } finally {
      setAnalysisLoading(false);
    }
  };

  // ---- backup: export / import ----
  const handleExportBackup = () => {
    const payload = {
      _exportedAt: new Date().toISOString(),
      _app: "livro-de-contas",
      entries,
      categories,
      investments,
      incomeSources,
      incomeEntries,
      recurringBills,
      recurringIncome,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const dateStr = now.toISOString().slice(0, 10);
    const a = document.createElement("a");
    a.href = url;
    a.download = `livro-de-contas-backup-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (file) => {
    setImportError(null);
    setImportSuccess(false);
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        if (!data || typeof data !== "object") throw new Error("Arquivo inválido.");
        persist(
          Array.isArray(data.entries) ? data.entries : entries,
          Array.isArray(data.categories) && data.categories.length ? data.categories : categories,
          data.investments || investments,
          Array.isArray(data.incomeSources) && data.incomeSources.length ? data.incomeSources : incomeSources,
          Array.isArray(data.incomeEntries) ? data.incomeEntries : incomeEntries,
          Array.isArray(data.recurringBills) ? data.recurringBills : recurringBills,
          Array.isArray(data.recurringIncome) ? data.recurringIncome : recurringIncome
        );
        setImportSuccess(true);
        setTimeout(() => setImportSuccess(false), 4000);
      } catch (e) {
        console.error("Erro ao importar backup:", e);
        setImportError("Não consegui ler esse arquivo. Verifique se é um backup exportado por este app.");
      }
    };
    reader.onerror = () => setImportError("Não consegui ler o arquivo selecionado.");
    reader.readAsText(file);
  };

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: COLORS.paper, fontFamily: "'Inter', sans-serif", color: COLORS.inkMuted }}>
        Carregando seu livro de contas…
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: COLORS.paper, fontFamily: "'Inter', sans-serif", color: COLORS.ink, paddingBottom: 80 }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;600;700&display=swap');
        * { box-sizing: border-box; }
        input:focus, select:focus, button:focus-visible { outline: 2px solid ${COLORS.gold}; outline-offset: 2px; }
        ::-webkit-scrollbar { height: 8px; width: 8px; }
        ::-webkit-scrollbar-thumb { background: ${COLORS.ruleStrong}; border-radius: 4px; }
        .cell-btn:hover { filter: brightness(0.96); }
        .spin-icon { animation: spin 1s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>

      <div style={{ background: COLORS.ink, color: "#EFF2EA", padding: "28px 20px 22px" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18, flexWrap: "wrap", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Wallet size={22} strokeWidth={2} />
              <h1 style={{ fontFamily: "'Fraunces', serif", fontSize: 22, fontWeight: 600, margin: 0, letterSpacing: "0.01em" }}>
                Livro de Contas
              </h1>
              <button
                onClick={() => setBackupModalOpen(true)}
                style={{ display: "flex", alignItems: "center", gap: 5, background: "rgba(239,242,234,0.12)", border: "1px solid rgba(239,242,234,0.25)", color: "#EFF2EA", borderRadius: 8, padding: "5px 10px", fontSize: 11.5, fontWeight: 600, cursor: "pointer", marginLeft: 4 }}
                aria-label="Backup dos dados"
              >
                <ShieldCheck size={13} /> Backup
              </button>
            </div>

            <div style={{ display: "flex", background: "rgba(239,242,234,0.12)", borderRadius: 9, padding: 3, gap: 2, flexWrap: "wrap" }}>
              <ViewToggleBtn active={mainTab === "contas"} onClick={() => setMainTab("contas")} icon={<Wallet size={14} />} label="Contas" />
              <ViewToggleBtn active={mainTab === "recebidos"} onClick={() => setMainTab("recebidos")} icon={<Banknote size={14} />} label="Recebidos" />
              <ViewToggleBtn active={mainTab === "investimentos"} onClick={() => setMainTab("investimentos")} icon={<PiggyBank size={14} />} label="Investimentos" />
            </div>
          </div>

          {(mainTab === "contas" || mainTab === "recebidos") && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", marginBottom: 14 }}>
            <div style={{ display: "flex", background: "rgba(239,242,234,0.12)", borderRadius: 9, padding: 3, gap: 2 }}>
              <ViewToggleBtn active={view === "grid"} onClick={() => setView("grid")} icon={<LayoutGrid size={14} />} label="Visão geral" />
              <ViewToggleBtn active={view === "list"} onClick={() => setView("list")} icon={<List size={14} />} label="Lista" />
            </div>
          </div>
          )}

          {mainTab === "contas" && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <button onClick={() => changeMonth(-1)} aria-label="Mês anterior" style={navBtnStyle}><ChevronLeft size={18} /></button>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: 26, fontWeight: 600, minWidth: 190, textAlign: "center" }}>
                {MONTHS[cursor.month - 1]} <span style={{ color: COLORS.gold }}>{cursor.year}</span>
              </div>
              <button onClick={() => changeMonth(1)} aria-label="Próximo mês" style={navBtnStyle}><ChevronRight size={18} /></button>
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <SummaryPill label="Recebido" value={incomeTotal} color="#2F7A4E" bg="rgba(47,122,78,0.2)" />
              <SummaryPill label="Pago" value={totals.paid} color={COLORS.paid} bg="rgba(47,93,138,0.18)" />
              <SummaryPill label="A pagar" value={totals.pending} color="#E08B7D" bg="rgba(176,57,44,0.22)" />
              {saldoAnterior !== 0 && (
                <SummaryPill
                  label="Saldo anterior"
                  value={saldoAnterior}
                  color={saldoAnterior >= 0 ? "#7FD1A8" : "#E08B7D"}
                  bg={saldoAnterior >= 0 ? "rgba(47,122,78,0.22)" : "rgba(176,57,44,0.22)"}
                />
              )}
              <SummaryPill
                label="Saldo total"
                value={saldoAposPagarTudo}
                color={saldoAposPagarTudo >= 0 ? "#7FD1A8" : "#E08B7D"}
                bg={saldoAposPagarTudo >= 0 ? "rgba(47,122,78,0.22)" : "rgba(176,57,44,0.22)"}
              />
            </div>
          </div>
          )}

          {mainTab === "recebidos" && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <button onClick={() => changeMonth(-1)} aria-label="Mês anterior" style={navBtnStyle}><ChevronLeft size={18} /></button>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: 26, fontWeight: 600, minWidth: 190, textAlign: "center" }}>
                {MONTHS[cursor.month - 1]} <span style={{ color: COLORS.gold }}>{cursor.year}</span>
              </div>
              <button onClick={() => changeMonth(1)} aria-label="Próximo mês" style={navBtnStyle}><ChevronRight size={18} /></button>
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <SummaryPill label="Recebido no mês" value={incomeTotal} color="#2F7A4E" bg="rgba(47,122,78,0.2)" />
              <SummaryPill label="Já pago" value={totals.paid} color={COLORS.paid} bg="rgba(47,93,138,0.18)" />
              {saldoAnterior !== 0 && (
                <SummaryPill
                  label="Saldo anterior"
                  value={saldoAnterior}
                  color={saldoAnterior >= 0 ? "#7FD1A8" : "#E08B7D"}
                  bg={saldoAnterior >= 0 ? "rgba(47,122,78,0.22)" : "rgba(176,57,44,0.22)"}
                />
              )}
              <SummaryPill
                label="Saldo total"
                value={saldoAposPagarTudo}
                color={saldoAposPagarTudo >= 0 ? "#7FD1A8" : "#E08B7D"}
                bg={saldoAposPagarTudo >= 0 ? "rgba(47,122,78,0.22)" : "rgba(176,57,44,0.22)"}
              />
            </div>
          </div>
          )}
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "22px 20px 0" }}>

        {error && (
          <div style={{ background: COLORS.pendingBg, color: COLORS.pending, padding: "10px 14px", borderRadius: 8, marginBottom: 16, fontSize: 13.5 }}>
            {error}
          </div>
        )}

        {mainTab === "contas" && (
        <>
        <div style={{ background: COLORS.panel, border: `1px solid ${COLORS.rule}`, borderRadius: 12, padding: "18px 20px", marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <div style={{ fontFamily: "'Fraunces', serif", fontSize: 15, fontWeight: 600, color: COLORS.ink }}>
              Por categoria
            </div>
            <button onClick={openCategoryManager} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: `1px solid ${COLORS.rule}`, borderRadius: 8, padding: "6px 10px", fontSize: 12, fontWeight: 600, color: COLORS.inkMuted, cursor: "pointer" }}>
              <Settings2 size={13} /> Editar categorias
            </button>
          </div>
          <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", columnGap: 24 }}>
            {byCategory.map((c) => (
              <div key={c.id} style={{ display: "grid", gridTemplateColumns: "110px 1fr 78px", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.name}</span>
                <div style={{ height: 7, background: COLORS.paper, borderRadius: 999, overflow: "hidden", border: `1px solid ${COLORS.rule}` }}>
                  <div style={{ width: `${Math.max(2, c.pct * 100)}%`, height: "100%", background: c.color, borderRadius: 999 }} />
                </div>
                <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, textAlign: "right", color: COLORS.inkMuted }}>R$ {fmtBRL(c.total)}</span>
              </div>
            ))}
          </div>
        </div>

        {view === "grid" ? (
          <div style={{ background: COLORS.panel, border: `1px solid ${COLORS.rule}`, borderRadius: 12, overflow: "hidden", marginBottom: 24 }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ borderCollapse: "collapse", width: "100%", minWidth: 720 }}>
                <thead>
                  <tr>
                    <th style={{ ...thStyle, position: "sticky", left: 0, background: COLORS.paper, zIndex: 2, minWidth: 76 }}>Dia</th>
                    {categories.map((c) => (
                      <th key={c.id} style={{ ...thStyle, color: c.color, minWidth: 108 }}>{c.name}</th>
                    ))}
                    <th style={{ ...thStyle, minWidth: 100 }}>Total dia</th>
                  </tr>
                </thead>
                <tbody>
                  {grid.map((row) => (
                    <tr key={row.day}>
                      <td style={{ ...tdDayStyle, position: "sticky", left: 0, background: COLORS.panel, zIndex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: 13.5 }}>{row.day}</div>
                        <div style={{ fontSize: 9.5, color: COLORS.inkMuted, textTransform: "uppercase" }}>{weekdayFor(row.day)}</div>
                      </td>
                      {categories.map((c) => {
                        const cell = row.cells[c.id];
                        const bg = !cell.hasData ? "transparent" : cell.pending ? COLORS.pendingBg : COLORS.paidBg;
                        const fg = !cell.hasData ? COLORS.ruleStrong : cell.pending ? COLORS.pending : COLORS.paid;
                        return (
                          <td key={c.id} style={{ padding: 3, borderBottom: `1px solid ${COLORS.rule}`, borderLeft: `1px solid ${COLORS.rule}` }}>
                            <button
                              className="cell-btn"
                              onClick={() => openCell(row.day, c.id, cell.entries)}
                              title={cell.hasData ? (cell.entries[0].note || "") : ""}
                              style={{
                                position: "relative", width: "100%", border: "none", borderRadius: 6, padding: "8px 6px",
                                background: bg, color: fg, cursor: "pointer",
                                fontFamily: "'IBM Plex Mono', monospace", fontSize: 12.5, fontWeight: cell.hasData ? 700 : 400,
                                textAlign: "center",
                              }}
                            >
                              {cell.hasData ? fmtBRL(cell.total) : "+"}
                              {cell.hasData && cell.entries[0].note && (
                                <span style={{ position: "absolute", top: 2, right: 3, width: 6, height: 6, borderRadius: "50%", background: COLORS.gold }} />
                              )}
                              {cell.hasData && cell.entries[0].note && (
                                <div style={{ fontSize: 9, fontWeight: 500, fontFamily: "'Inter', sans-serif", opacity: 0.85, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 96, margin: "2px auto 0" }}>
                                  {cell.entries[0].note}
                                </div>
                              )}
                            </button>
                          </td>
                        );
                      })}
                      <td style={{ ...tdDayStyle, textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, borderLeft: `1px solid ${COLORS.rule}` }}>
                        {row.dayTotal > 0 ? `R$ ${fmtBRL(row.dayTotal)}` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td style={{ ...tdDayStyle, position: "sticky", left: 0, background: COLORS.goldBg, fontWeight: 700, zIndex: 1 }}>Total</td>
                    {categories.map((c) => (
                      <td key={c.id} style={{ ...tdDayStyle, background: COLORS.goldBg, textAlign: "center", fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, borderLeft: `1px solid ${COLORS.rule}` }}>
                        R$ {fmtBRL(byCategory.find((b) => b.id === c.id)?.total || 0)}
                      </td>
                    ))}
                    <td style={{ ...tdDayStyle, background: COLORS.goldBg, textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, borderLeft: `1px solid ${COLORS.rule}` }}>
                      R$ {fmtBRL(totals.total)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <div style={{ display: "flex", gap: 16, alignItems: "center", padding: "10px 16px", borderTop: `1px solid ${COLORS.rule}`, fontSize: 11.5, color: COLORS.inkMuted, flexWrap: "wrap" }}>
              <LegendDot color={COLORS.paid} bg={COLORS.paidBg} label="Pago" />
              <LegendDot color={COLORS.pending} bg={COLORS.pendingBg} label="A pagar" />
              <span>Toque em qualquer célula para lançar ou editar um valor</span>
            </div>
          </div>
        ) : (
          <>
            <div style={{ fontFamily: "'Fraunces', serif", fontSize: 17, fontWeight: 600, marginBottom: 12 }}>Lançamentos</div>
            {monthEntries.length === 0 ? (
              <div style={{ background: COLORS.panel, border: `1px dashed ${COLORS.ruleStrong}`, borderRadius: 12, padding: "36px 20px", textAlign: "center", color: COLORS.inkMuted }}>
                Nenhum lançamento em {MONTHS[cursor.month - 1]} ainda.
              </div>
            ) : (
              <div style={{ display: "grid", gap: 8, marginBottom: 24 }}>
                {monthEntries.map((e) => {
                  const cat = catById(e.categoryId);
                  const paid = e.status === "pago";
                  return (
                    <div key={e.id} style={{ background: COLORS.panel, border: `1px solid ${COLORS.rule}`, borderLeft: `4px solid ${paid ? COLORS.paid : COLORS.pending}`, borderRadius: 10, padding: "12px 14px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                      <div style={{ width: 44, textAlign: "center", flexShrink: 0 }}>
                        <div style={{ fontFamily: "'Fraunces', serif", fontSize: 18, fontWeight: 700, lineHeight: 1 }}>{e.day}</div>
                        <div style={{ fontSize: 10.5, color: COLORS.inkMuted, textTransform: "uppercase" }}>{weekdayFor(e.day)}</div>
                      </div>
                      <span style={{ background: cat ? `${cat.color}22` : "#eee", color: cat ? cat.color : "#666", fontSize: 11.5, fontWeight: 700, padding: "4px 10px", borderRadius: 999, whiteSpace: "nowrap" }}>
                        {cat ? cat.name : "—"}
                      </span>
                      <div style={{ flex: 1, minWidth: 100 }}>
                        <div style={{ fontSize: 13.5, color: COLORS.inkMuted }}>
                          {e.description || <span style={{ opacity: 0.5 }}>sem descrição</span>}
                        </div>
                        {e.note && (
                          <div style={{ display: "inline-flex", alignItems: "center", gap: 4, marginTop: 3, background: COLORS.goldBg, color: COLORS.gold, fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 999 }}>
                            {e.note}
                          </div>
                        )}
                      </div>
                      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, fontSize: 15, color: paid ? COLORS.paid : COLORS.pending, minWidth: 90, textAlign: "right" }}>
                        R$ {fmtBRL(e.amount)}
                      </div>
                      <button onClick={() => toggleStatus(e)} style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }} title="Alternar status">
                        <Stamp paid={paid} />
                      </button>
                      <div style={{ display: "flex", gap: 4 }}>
                        <button onClick={() => openEdit(e)} style={iconBtnStyle} aria-label="Editar"><Pencil size={15} /></button>
                        <button onClick={() => removeEntry(e.id)} style={{ ...iconBtnStyle, color: COLORS.pending }} aria-label="Excluir"><Trash2 size={15} /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
        </>
        )}

        {mainTab === "recebidos" && (
          <>
            <div style={{ background: COLORS.panel, border: `1px solid ${COLORS.rule}`, borderRadius: 12, padding: "18px 20px", marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <div style={{ fontFamily: "'Fraunces', serif", fontSize: 15, fontWeight: 600, color: COLORS.ink }}>
                  Por fonte
                </div>
                <button onClick={openIncomeSourceManager} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: `1px solid ${COLORS.rule}`, borderRadius: 8, padding: "6px 10px", fontSize: 12, fontWeight: 600, color: COLORS.inkMuted, cursor: "pointer" }}>
                  <Settings2 size={13} /> Editar fontes
                </button>
              </div>
              <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", columnGap: 24 }}>
                {incomeBySource.map((s) => (
                  <div key={s.id} style={{ display: "grid", gridTemplateColumns: "110px 1fr 78px", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.name}</span>
                    <div style={{ height: 7, background: COLORS.paper, borderRadius: 999, overflow: "hidden", border: `1px solid ${COLORS.rule}` }}>
                      <div style={{ width: `${Math.max(2, s.pct * 100)}%`, height: "100%", background: s.color, borderRadius: 999 }} />
                    </div>
                    <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, textAlign: "right", color: COLORS.inkMuted }}>€ {fmtEUR(s.total)}</span>
                  </div>
                ))}
              </div>
            </div>

            {view === "grid" ? (
              <div style={{ background: COLORS.panel, border: `1px solid ${COLORS.rule}`, borderRadius: 12, overflow: "hidden", marginBottom: 24 }}>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ borderCollapse: "collapse", width: "100%", minWidth: 600 }}>
                    <thead>
                      <tr>
                        <th style={{ ...thStyle, position: "sticky", left: 0, background: COLORS.paper, zIndex: 2, minWidth: 76 }}>Dia</th>
                        {incomeSources.map((s) => (
                          <th key={s.id} style={{ ...thStyle, color: s.color, minWidth: 108 }}>{s.name}</th>
                        ))}
                        <th style={{ ...thStyle, minWidth: 100 }}>Total dia</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Array.from({ length: daysInMonth(cursor.year, cursor.month) }, (_, i) => i + 1).map((day) => {
                        const dayEntries = monthIncome.filter((e) => e.day === day);
                        const dayTotal = dayEntries.reduce((s, e) => s + (Number(e.amount) || 0), 0);
                        return (
                          <tr key={day}>
                            <td style={{ ...tdDayStyle, position: "sticky", left: 0, background: COLORS.panel, zIndex: 1 }}>
                              <div style={{ fontWeight: 700, fontSize: 13.5 }}>{day}</div>
                              <div style={{ fontSize: 9.5, color: COLORS.inkMuted, textTransform: "uppercase" }}>{weekdayFor(day)}</div>
                            </td>
                            {incomeSources.map((s) => {
                              const es = dayEntries.filter((e) => e.sourceId === s.id);
                              const total = es.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
                              const hasData = es.length > 0;
                              return (
                                <td key={s.id} style={{ padding: 3, borderBottom: `1px solid ${COLORS.rule}`, borderLeft: `1px solid ${COLORS.rule}` }}>
                                  <button
                                    className="cell-btn"
                                    onClick={() => (hasData ? openEditIncome(es[0]) : (setIncomeEditing({ id: null, day, sourceId: s.id, description: "", amount: "" }), setIncomeModalOpen(true)))}
                                    style={{ width: "100%", border: "none", borderRadius: 6, padding: "8px 6px", background: hasData ? "rgba(47,122,78,0.12)" : "transparent", color: hasData ? "#2F7A4E" : COLORS.ruleStrong, cursor: "pointer", fontFamily: "'IBM Plex Mono', monospace", fontSize: 12.5, fontWeight: hasData ? 700 : 400, textAlign: "center" }}
                                  >
                                    {hasData ? fmtEUR(total) : "+"}
                                  </button>
                                </td>
                              );
                            })}
                            <td style={{ ...tdDayStyle, textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, borderLeft: `1px solid ${COLORS.rule}` }}>
                              {dayTotal > 0 ? `€ ${fmtEUR(dayTotal)}` : "—"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td style={{ ...tdDayStyle, position: "sticky", left: 0, background: COLORS.goldBg, fontWeight: 700, zIndex: 1 }}>Total</td>
                        {incomeSources.map((s) => (
                          <td key={s.id} style={{ ...tdDayStyle, background: COLORS.goldBg, textAlign: "center", fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, borderLeft: `1px solid ${COLORS.rule}` }}>
                            € {fmtEUR(incomeBySource.find((b) => b.id === s.id)?.total || 0)}
                          </td>
                        ))}
                        <td style={{ ...tdDayStyle, background: COLORS.goldBg, textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, borderLeft: `1px solid ${COLORS.rule}` }}>
                          € {fmtEUR(incomeTotal)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
                <div style={{ display: "flex", gap: 16, alignItems: "center", padding: "10px 16px", borderTop: `1px solid ${COLORS.rule}`, fontSize: 11.5, color: COLORS.inkMuted, flexWrap: "wrap" }}>
                  <span>Toque em qualquer célula para lançar ou editar um recebimento</span>
                </div>
              </div>
            ) : (
              <>
                <div style={{ fontFamily: "'Fraunces', serif", fontSize: 17, fontWeight: 600, marginBottom: 12 }}>Recebimentos</div>
                {monthIncome.length === 0 ? (
                  <div style={{ background: COLORS.panel, border: `1px dashed ${COLORS.ruleStrong}`, borderRadius: 12, padding: "36px 20px", textAlign: "center", color: COLORS.inkMuted }}>
                    Nenhum recebimento em {MONTHS[cursor.month - 1]} ainda.
                  </div>
                ) : (
                  <div style={{ display: "grid", gap: 8, marginBottom: 24 }}>
                    {monthIncome.map((e) => {
                      const src = sourceById(e.sourceId);
                      return (
                        <div key={e.id} style={{ background: COLORS.panel, border: `1px solid ${COLORS.rule}`, borderLeft: "4px solid #2F7A4E", borderRadius: 10, padding: "12px 14px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                          <div style={{ width: 44, textAlign: "center", flexShrink: 0 }}>
                            <div style={{ fontFamily: "'Fraunces', serif", fontSize: 18, fontWeight: 700, lineHeight: 1 }}>{e.day}</div>
                            <div style={{ fontSize: 10.5, color: COLORS.inkMuted, textTransform: "uppercase" }}>{weekdayFor(e.day)}</div>
                          </div>
                          <span style={{ background: src ? `${src.color}22` : "#eee", color: src ? src.color : "#666", fontSize: 11.5, fontWeight: 700, padding: "4px 10px", borderRadius: 999, whiteSpace: "nowrap" }}>
                            {src ? src.name : "—"}
                          </span>
                          <div style={{ flex: 1, minWidth: 100, fontSize: 13.5, color: COLORS.inkMuted }}>
                            {e.description || <span style={{ opacity: 0.5 }}>sem descrição</span>}
                          </div>
                          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, fontSize: 15, color: "#2F7A4E", minWidth: 90, textAlign: "right" }}>
                            € {fmtEUR(e.amount)}
                          </div>
                          <div style={{ display: "flex", gap: 4 }}>
                            <button onClick={() => openEditIncome(e)} style={iconBtnStyle} aria-label="Editar"><Pencil size={15} /></button>
                            <button onClick={() => removeIncome(e.id)} style={{ ...iconBtnStyle, color: COLORS.pending }} aria-label="Excluir"><Trash2 size={15} /></button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </>
        )}

        {mainTab === "investimentos" && (
          <>
            <div style={{ background: COLORS.panel, border: `1px solid ${COLORS.rule}`, borderRadius: 12, padding: "24px 22px", marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18, flexWrap: "wrap", gap: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <Target size={20} color={COLORS.gold} />
                  <div style={{ fontFamily: "'Fraunces', serif", fontSize: 19, fontWeight: 600 }}>
                    Meta {investments.goalYear}: €{fmtEUR(investments.goalAmount)}
                  </div>
                </div>
                <button onClick={openGoalModal} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: `1px solid ${COLORS.rule}`, borderRadius: 8, padding: "6px 10px", fontSize: 12, fontWeight: 600, color: COLORS.inkMuted, cursor: "pointer" }}>
                  <Pencil size={13} /> Editar meta
                </button>
              </div>

              <div style={{ height: 14, background: COLORS.paper, borderRadius: 999, overflow: "hidden", border: `1px solid ${COLORS.rule}`, marginBottom: 16 }}>
                <div style={{ width: `${Math.max(2, investProgressPct)}%`, height: "100%", background: `linear-gradient(90deg, #3E7C74, ${COLORS.gold})`, borderRadius: 999, transition: "width 0.4s" }} />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 14 }}>
                <StatBlock label="Acumulado" value={`€ ${fmtEUR(totalAccumulated)}`} color="#3E7C74" />
                <StatBlock label="Progresso" value={`${investProgressPct.toFixed(1)}%`} color={COLORS.gold} />
                <StatBlock label="Faltam" value={`€ ${fmtEUR(investRemaining)}`} color={COLORS.pending} />
                <StatBlock label="Poupar / mês" value={`€ ${fmtEUR(neededPerMonth)}`} color={COLORS.paid} />
              </div>
            </div>

            {/* Trade Republic — análise mensal */}
            <div style={{ background: COLORS.panel, border: `1px solid ${COLORS.rule}`, borderRadius: 12, padding: "20px 22px", marginBottom: 24 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6, flexWrap: "wrap", gap: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <LineChart size={19} color="#3E7C74" />
                  <div style={{ fontFamily: "'Fraunces', serif", fontSize: 17, fontWeight: 600 }}>
                    Trade Republic · Melhores opções do mês
                  </div>
                </div>
                <button
                  onClick={generateAnalysis}
                  disabled={analysisLoading}
                  style={{ display: "flex", alignItems: "center", gap: 6, background: analysisLoading ? COLORS.paper : COLORS.ink, color: analysisLoading ? COLORS.inkMuted : "#fff", border: "none", borderRadius: 8, padding: "8px 14px", fontSize: 12.5, fontWeight: 600, cursor: analysisLoading ? "default" : "pointer" }}
                >
                  <RefreshCw size={13} className={analysisLoading ? "spin-icon" : ""} />
                  {analysisLoading ? "Pesquisando…" : analysis ? "Atualizar análise" : "Gerar análise deste mês"}
                </button>
              </div>

              {analysis && (
                <div style={{ fontSize: 11.5, color: COLORS.inkMuted, marginBottom: 16 }}>
                  Gerada para {analysis.geradoEm}
                  {analysis._fetchedAt ? ` · buscado em ${new Date(analysis._fetchedAt).toLocaleDateString("pt-BR")}` : ""}
                </div>
              )}

              {analysisError && (
                <div style={{ background: COLORS.pendingBg, color: COLORS.pending, padding: "10px 14px", borderRadius: 8, marginBottom: 16, fontSize: 13 }}>
                  {analysisError}
                </div>
              )}

              {!analysis && !analysisLoading && !analysisError && (
                <div style={{ border: `1px dashed ${COLORS.ruleStrong}`, borderRadius: 10, padding: "24px 18px", textAlign: "center", color: COLORS.inkMuted, fontSize: 13.5 }}>
                  Ainda não tem uma análise gerada. Toque em <strong style={{ color: COLORS.ink }}>"Gerar análise deste mês"</strong> — eu busco na web os ETFs, o BTC e as ações com melhor retorno nos últimos 3 anos antes de você fazer seu aporte.
                </div>
              )}

              {analysisLoading && (
                <div style={{ padding: "24px 18px", textAlign: "center", color: COLORS.inkMuted, fontSize: 13.5 }}>
                  Buscando dados atualizados de mercado…
                </div>
              )}

              {analysis && !analysisLoading && (
                <div style={{ display: "grid", gap: 18 }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#3E7C74", marginBottom: 8 }}>ETFs</div>
                    <div style={{ display: "grid", gap: 8 }}>
                      {(analysis.etfs || []).map((it, i) => (
                        <AnalysisRow key={i} name={it.nome} ticker={it.ticker} ret={it.retorno3anos} note={it.comentario} color="#3E7C74" />
                      ))}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: COLORS.gold, marginBottom: 8 }}>Bitcoin</div>
                    {analysis.btc && (
                      <div style={{ background: COLORS.goldBg, borderRadius: 10, padding: "12px 14px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                        <Bitcoin size={20} color={COLORS.gold} style={{ flexShrink: 0 }} />
                        <div style={{ flex: 1, minWidth: 140 }}>
                          <div style={{ fontSize: 13.5, fontWeight: 700, color: COLORS.ink }}>{analysis.btc.precoAtual}</div>
                          <div style={{ fontSize: 12, color: COLORS.inkMuted }}>{analysis.btc.comentario}</div>
                        </div>
                        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, fontSize: 15, color: COLORS.gold }}>
                          {analysis.btc.retorno3anos}
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#7A4B6B", marginBottom: 8 }}>Ações</div>
                    <div style={{ display: "grid", gap: 8 }}>
                      {(analysis.acoes || []).map((it, i) => (
                        <AnalysisRow key={i} name={it.nome} ticker={it.ticker} ret={it.retorno3anos} note={it.comentario} color="#7A4B6B" />
                      ))}
                    </div>
                  </div>

                  {analysis.aviso && (
                    <div style={{ display: "flex", gap: 8, alignItems: "flex-start", background: COLORS.paper, border: `1px solid ${COLORS.rule}`, borderRadius: 8, padding: "10px 12px" }}>
                      <AlertTriangle size={14} color={COLORS.inkMuted} style={{ flexShrink: 0, marginTop: 2 }} />
                      <div style={{ fontSize: 11.5, color: COLORS.inkMuted, lineHeight: 1.4 }}>{analysis.aviso}</div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Investimento em BTC */}
            <div style={{ background: COLORS.panel, border: `1px solid ${COLORS.rule}`, borderRadius: 12, padding: "20px 22px", marginBottom: 24 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6, flexWrap: "wrap", gap: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <Bitcoin size={19} color={COLORS.gold} />
                  <div style={{ fontFamily: "'Fraunces', serif", fontSize: 17, fontWeight: 600 }}>
                    Investimento em BTC
                  </div>
                </div>
                <button onClick={openNewBtcTx} style={{ display: "flex", alignItems: "center", gap: 6, background: COLORS.ink, color: "#fff", border: "none", borderRadius: 8, padding: "8px 14px", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}>
                  <Plus size={14} /> Comprar BTC
                </button>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
                <Coins size={14} color={COLORS.inkMuted} />
                {btcPriceLoading ? (
                  <span style={{ fontSize: 12.5, color: COLORS.inkMuted }}>Buscando preço do BTC…</span>
                ) : btcPrice ? (
                  <span style={{ fontSize: 12.5, color: COLORS.inkMuted }}>
                    1 BTC = <strong style={{ color: COLORS.ink, fontFamily: "'IBM Plex Mono', monospace" }}>€ {fmtEUR(btcPrice)}</strong>
                    {btcPriceUpdatedAt ? ` · atualizado às ${btcPriceUpdatedAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}` : ""}
                  </span>
                ) : (
                  <span style={{ fontSize: 12.5, color: COLORS.inkMuted }}>Preço do BTC ainda não carregado</span>
                )}
                <button onClick={fetchBtcPrice} disabled={btcPriceLoading} style={{ background: "none", border: "none", color: COLORS.gold, cursor: btcPriceLoading ? "default" : "pointer", padding: 2, display: "flex", alignItems: "center" }} aria-label="Atualizar preço">
                  <RefreshCw size={13} className={btcPriceLoading ? "spin-icon" : ""} />
                </button>
              </div>

              {btcPriceError && (
                <div style={{ background: COLORS.pendingBg, color: COLORS.pending, padding: "10px 14px", borderRadius: 8, marginBottom: 16, fontSize: 13 }}>
                  {btcPriceError}
                </div>
              )}

              {btcTransactions.length === 0 ? (
                <div style={{ border: `1px dashed ${COLORS.ruleStrong}`, borderRadius: 10, padding: "24px 18px", textAlign: "center", color: COLORS.inkMuted, fontSize: 13.5, marginBottom: 16 }}>
                  Nenhuma compra de BTC registrada ainda. Toque em <strong style={{ color: COLORS.ink }}>"Comprar BTC"</strong> — eu uso o preço do dia pra calcular quanto BTC isso representa.
                </div>
              ) : (
                <div style={{ display: "grid", gap: 8, marginBottom: 16 }}>
                  {[...btcTransactions].sort((a, b) => (a.date < b.date ? 1 : -1)).map((t) => (
                    <div key={t.id} style={{ background: COLORS.paper, border: `1px solid ${COLORS.rule}`, borderLeft: `4px solid ${COLORS.gold}`, borderRadius: 10, padding: "12px 14px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                      <div style={{ fontSize: 13, color: COLORS.inkMuted, minWidth: 90 }}>
                        {new Date(t.date + "T00:00:00").toLocaleDateString("pt-BR")}
                      </div>
                      <div style={{ flex: 1, minWidth: 100, fontSize: 13.5, color: COLORS.inkMuted }}>
                        {t.note || <span style={{ opacity: 0.5 }}>sem observação</span>}
                        <div style={{ fontSize: 11, color: COLORS.inkMuted, opacity: 0.8 }}>
                          {t.mode === "btc" ? "aporte em BTC" : "aporte em €"} · preço no dia: € {fmtEUR(t.priceEUR)}
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, fontSize: 14, color: COLORS.gold }}>€ {fmtEUR(t.eurAmount)}</div>
                        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, color: COLORS.inkMuted }}>{fmtBTC(t.btcAmount)} BTC</div>
                      </div>
                      <div style={{ display: "flex", gap: 4 }}>
                        <button onClick={() => openEditBtcTx(t)} style={iconBtnStyle} aria-label="Editar"><Pencil size={15} /></button>
                        <button onClick={() => removeBtcTx(t.id)} style={{ ...iconBtnStyle, color: COLORS.pending }} aria-label="Excluir"><Trash2 size={15} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, paddingTop: 14, borderTop: `1px solid ${COLORS.rule}` }}>
                <StatBlock label="Total investido" value={`€ ${fmtEUR(btcTotals.totalEUR)}`} color={COLORS.gold} />
                <StatBlock label="Total em BTC" value={`${fmtBTC(btcTotals.totalBTC)} BTC`} color={COLORS.gold} />
                <StatBlock
                  label="Valor atual estimado"
                  value={btcTotals.currentValueEUR !== null ? `€ ${fmtEUR(btcTotals.currentValueEUR)}` : "—"}
                  color={btcTotals.currentValueEUR !== null && btcTotals.currentValueEUR >= btcTotals.totalEUR ? COLORS.paid : COLORS.pending}
                />
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: 17, fontWeight: 600 }}>Aportes</div>
              <button onClick={openNewContribution} style={{ display: "flex", alignItems: "center", gap: 6, background: COLORS.ink, color: "#fff", border: "none", borderRadius: 8, padding: "8px 14px", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}>
                <Plus size={14} /> Novo aporte
              </button>
            </div>

            {investments.contributions.length === 0 ? (
              <div style={{ background: COLORS.panel, border: `1px dashed ${COLORS.ruleStrong}`, borderRadius: 12, padding: "36px 20px", textAlign: "center", color: COLORS.inkMuted }}>
                Nenhum aporte registrado ainda. Toque em <strong style={{ color: COLORS.ink }}>"Novo aporte"</strong> para começar a acumular rumo aos {investments.goalYear}.
              </div>
            ) : (
              <div style={{ display: "grid", gap: 8, marginBottom: 24 }}>
                {[...investments.contributions].sort((a, b) => (a.date < b.date ? 1 : -1)).map((c) => (
                  <div key={c.id} style={{ background: COLORS.panel, border: `1px solid ${COLORS.rule}`, borderLeft: "4px solid #3E7C74", borderRadius: 10, padding: "12px 14px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                    <TrendingUp size={16} color="#3E7C74" style={{ flexShrink: 0 }} />
                    <div style={{ fontSize: 13, color: COLORS.inkMuted, minWidth: 90 }}>
                      {new Date(c.date + "T00:00:00").toLocaleDateString("pt-BR")}
                    </div>
                    <div style={{ flex: 1, minWidth: 100, fontSize: 13.5, color: COLORS.inkMuted }}>
                      {c.note || <span style={{ opacity: 0.5 }}>sem observação</span>}
                    </div>
                    <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, fontSize: 15, color: "#3E7C74", minWidth: 90, textAlign: "right" }}>
                      € {fmtEUR(c.amount)}
                    </div>
                    <div style={{ display: "flex", gap: 4 }}>
                      <button onClick={() => openEditContribution(c)} style={iconBtnStyle} aria-label="Editar"><Pencil size={15} /></button>
                      <button onClick={() => removeContribution(c.id)} style={{ ...iconBtnStyle, color: COLORS.pending }} aria-label="Excluir"><Trash2 size={15} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {(mainTab === "contas" || mainTab === "recebidos") && (
      <button
        onClick={() => (mainTab === "contas" ? openNew() : openNewIncome())}
        style={{ position: "fixed", bottom: 24, right: 24, width: 56, height: 56, borderRadius: "50%", background: mainTab === "contas" ? COLORS.gold : "#2F7A4E", color: "#fff", border: "none", boxShadow: mainTab === "contas" ? "0 6px 18px rgba(185,134,46,0.45)" : "0 6px 18px rgba(47,122,78,0.45)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
        aria-label={mainTab === "contas" ? "Nova conta" : "Novo recebimento"}
      >
        <Plus size={26} />
      </button>
      )}

      {modalOpen && editing && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(31,43,36,0.55)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 50 }} onClick={() => setModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: COLORS.panel, width: "100%", maxWidth: 480, borderRadius: "16px 16px 0 0", padding: 22, maxHeight: "88vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: 18, fontWeight: 600 }}>{editing.id ? "Editar lançamento" : "Nova conta"}</div>
              <button onClick={() => setModalOpen(false)} style={iconBtnStyle}><X size={18} /></button>
            </div>
            <div style={{ display: "grid", gap: 14 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <Field label="Dia do mês">
                  <input type="number" min={1} max={31} value={editing.day} onChange={(ev) => setEditing({ ...editing, day: ev.target.value })} style={inputStyle} />
                </Field>
                <Field label="Valor (R$)">
                  <input type="text" inputMode="decimal" placeholder="0,00" value={editing.amount} onChange={(ev) => setEditing({ ...editing, amount: ev.target.value })} style={inputStyle} />
                </Field>
              </div>
              <Field label="Categoria">
                <select value={editing.categoryId} onChange={(ev) => setEditing({ ...editing, categoryId: ev.target.value })} style={inputStyle}>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>
              <Field label="Descrição (opcional)">
                <input type="text" placeholder="ex: Conta de luz de junho" value={editing.description} onChange={(ev) => setEditing({ ...editing, description: ev.target.value })} style={inputStyle} />
              </Field>
              <Field label="Histórico (o que é essa operação fora da rotina?)">
                <input type="text" placeholder="ex: Parcela 01 de 03 · Cachê do show de sábado" value={editing.note} onChange={(ev) => setEditing({ ...editing, note: ev.target.value })} style={inputStyle} />
              </Field>
              <Field label="Status">
                <div style={{ display: "flex", gap: 10 }}>
                  <StatusOption active={editing.status === "pago"} label="Pago" color={COLORS.paid} bg={COLORS.paidBg} onClick={() => setEditing({ ...editing, status: "pago" })} />
                  <StatusOption active={editing.status === "apagar"} label="A pagar" color={COLORS.pending} bg={COLORS.pendingBg} onClick={() => setEditing({ ...editing, status: "apagar" })} />
                </div>
              </Field>
              <label style={{ display: "flex", alignItems: "center", gap: 8, background: editing.isFixed ? COLORS.goldBg : COLORS.paper, border: `1px solid ${editing.isFixed ? COLORS.gold : COLORS.rule}`, borderRadius: 8, padding: "10px 12px", cursor: "pointer" }}>
                <input type="checkbox" checked={!!editing.isFixed} onChange={(ev) => setEditing({ ...editing, isFixed: ev.target.checked })} style={{ width: 16, height: 16, accentColor: COLORS.gold }} />
                <span style={{ fontSize: 13, fontWeight: 600, color: COLORS.ink }}>Despesa fixa — repetir todo mês automaticamente</span>
              </label>
              <div style={{ display: "flex", gap: 10 }}>
                {editing.id && (
                  <button onClick={() => removeEntry(editing.id)} style={{ background: COLORS.pendingBg, color: COLORS.pending, border: "none", borderRadius: 10, padding: "13px 16px", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>
                    Excluir
                  </button>
                )}
                <button onClick={saveEntry} style={{ flex: 1, background: COLORS.ink, color: "#fff", border: "none", borderRadius: 10, padding: "13px 16px", fontWeight: 600, fontSize: 14.5, cursor: "pointer" }}>
                  {editing.id ? "Salvar alterações" : "Adicionar conta"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Backup modal */}
      {backupModalOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(31,43,36,0.55)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 50 }} onClick={() => setBackupModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: COLORS.panel, width: "100%", maxWidth: 480, borderRadius: "16px 16px 0 0", padding: 22, maxHeight: "88vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: 18, fontWeight: 600 }}>Backup dos dados</div>
              <button onClick={() => setBackupModalOpen(false)} style={iconBtnStyle}><X size={18} /></button>
            </div>

            <p style={{ fontSize: 13, color: COLORS.inkMuted, lineHeight: 1.5, marginTop: 0, marginBottom: 18 }}>
              Seus dados já ficam salvos automaticamente nesta conta. Mas para ter uma cópia de segurança de verdade — que você guarda no seu computador ou no Google Drive — exporte um arquivo de backup de vez em quando.
            </p>

            <button
              onClick={handleExportBackup}
              style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: COLORS.ink, color: "#fff", border: "none", borderRadius: 10, padding: "13px 16px", fontWeight: 600, fontSize: 14.5, cursor: "pointer", marginBottom: 12 }}
            >
              <Download size={16} /> Exportar backup (.json)
            </button>

            <label style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: COLORS.paper, border: `1px solid ${COLORS.rule}`, color: COLORS.ink, borderRadius: 10, padding: "13px 16px", fontWeight: 600, fontSize: 14.5, cursor: "pointer", boxSizing: "border-box" }}>
              <Upload size={16} /> Importar backup
              <input
                type="file"
                accept="application/json"
                style={{ display: "none" }}
                onChange={(ev) => {
                  const file = ev.target.files && ev.target.files[0];
                  if (file) handleImportBackup(file);
                  ev.target.value = "";
                }}
              />
            </label>

            {importError && (
              <div style={{ background: COLORS.pendingBg, color: COLORS.pending, padding: "10px 14px", borderRadius: 8, marginTop: 14, fontSize: 13 }}>
                {importError}
              </div>
            )}
            {importSuccess && (
              <div style={{ background: COLORS.paidBg, color: COLORS.paid, padding: "10px 14px", borderRadius: 8, marginTop: 14, fontSize: 13 }}>
                Backup importado com sucesso! Seus dados foram atualizados.
              </div>
            )}

            <div style={{ fontSize: 11.5, color: COLORS.inkMuted, marginTop: 16, lineHeight: 1.5 }}>
              ⚠️ Importar um backup substitui os dados atuais deste app pelos dados do arquivo. Se não tiver certeza, exporte um backup antes de importar outro.
            </div>
          </div>
        </div>
      )}

      {/* Category manager modal */}
      {categoryModalOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(31,43,36,0.55)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 50 }} onClick={() => setCategoryModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: COLORS.panel, width: "100%", maxWidth: 480, borderRadius: "16px 16px 0 0", padding: 22, maxHeight: "88vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: 18, fontWeight: 600 }}>Editar categorias</div>
              <button onClick={() => setCategoryModalOpen(false)} style={iconBtnStyle}><X size={18} /></button>
            </div>

            <div style={{ display: "grid", gap: 10, marginBottom: 16 }}>
              {tempCategories.map((c) => (
                <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ width: 12, height: 12, borderRadius: "50%", background: c.color, flexShrink: 0 }} />
                  <input value={c.name} onChange={(ev) => renameTempCategory(c.id, ev.target.value)} style={{ ...inputStyle, flex: 1 }} />
                  <button onClick={() => removeTempCategory(c.id)} style={{ ...iconBtnStyle, color: COLORS.pending }} aria-label="Remover categoria">
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
              <input value={newCatName} onChange={(ev) => setNewCatName(ev.target.value)} placeholder="Nova categoria" style={{ ...inputStyle, flex: 1 }} />
              <button onClick={addTempCategory} style={{ background: COLORS.paper, border: `1px solid ${COLORS.rule}`, borderRadius: 8, padding: "0 14px", fontWeight: 600, fontSize: 13, cursor: "pointer", color: COLORS.ink }}>
                Adicionar
              </button>
            </div>

            <button onClick={saveCategoryManager} style={{ width: "100%", background: COLORS.ink, color: "#fff", border: "none", borderRadius: 10, padding: "13px 16px", fontWeight: 600, fontSize: 14.5, cursor: "pointer" }}>
              Salvar categorias
            </button>
          </div>
        </div>
      )}

      {/* Income source manager modal */}
      {incomeSourceModalOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(31,43,36,0.55)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 50 }} onClick={() => setIncomeSourceModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: COLORS.panel, width: "100%", maxWidth: 480, borderRadius: "16px 16px 0 0", padding: 22, maxHeight: "88vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: 18, fontWeight: 600 }}>Editar fontes de renda</div>
              <button onClick={() => setIncomeSourceModalOpen(false)} style={iconBtnStyle}><X size={18} /></button>
            </div>

            <div style={{ display: "grid", gap: 10, marginBottom: 16 }}>
              {tempIncomeSources.map((s) => (
                <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ width: 12, height: 12, borderRadius: "50%", background: s.color, flexShrink: 0 }} />
                  <input value={s.name} onChange={(ev) => renameTempIncomeSource(s.id, ev.target.value)} style={{ ...inputStyle, flex: 1 }} />
                  <button onClick={() => removeTempIncomeSource(s.id)} style={{ ...iconBtnStyle, color: COLORS.pending }} aria-label="Remover fonte">
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
              <input value={newIncomeSourceName} onChange={(ev) => setNewIncomeSourceName(ev.target.value)} placeholder="Nova fonte de renda" style={{ ...inputStyle, flex: 1 }} />
              <button onClick={addTempIncomeSource} style={{ background: COLORS.paper, border: `1px solid ${COLORS.rule}`, borderRadius: 8, padding: "0 14px", fontWeight: 600, fontSize: 13, cursor: "pointer", color: COLORS.ink }}>
                Adicionar
              </button>
            </div>

            <button onClick={saveIncomeSourceManager} style={{ width: "100%", background: COLORS.ink, color: "#fff", border: "none", borderRadius: 10, padding: "13px 16px", fontWeight: 600, fontSize: 14.5, cursor: "pointer" }}>
              Salvar fontes
            </button>
          </div>
        </div>
      )}

      {/* Income entry modal */}
      {incomeModalOpen && incomeEditing && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(31,43,36,0.55)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 50 }} onClick={() => setIncomeModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: COLORS.panel, width: "100%", maxWidth: 480, borderRadius: "16px 16px 0 0", padding: 22, maxHeight: "88vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: 18, fontWeight: 600 }}>{incomeEditing.id ? "Editar recebimento" : "Novo recebimento"}</div>
              <button onClick={() => setIncomeModalOpen(false)} style={iconBtnStyle}><X size={18} /></button>
            </div>
            <div style={{ display: "grid", gap: 14 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <Field label="Dia do mês">
                  <input type="number" min={1} max={31} value={incomeEditing.day} onChange={(ev) => setIncomeEditing({ ...incomeEditing, day: ev.target.value })} style={inputStyle} />
                </Field>
                <Field label="Valor (€)">
                  <input type="text" inputMode="decimal" placeholder="0,00" value={incomeEditing.amount} onChange={(ev) => setIncomeEditing({ ...incomeEditing, amount: ev.target.value })} style={inputStyle} />
                </Field>
              </div>
              <Field label="Fonte">
                <select value={incomeEditing.sourceId} onChange={(ev) => setIncomeEditing({ ...incomeEditing, sourceId: ev.target.value })} style={inputStyle}>
                  {incomeSources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </Field>
              <Field label="Descrição (opcional)">
                <input type="text" placeholder="ex: Salário de julho" value={incomeEditing.description} onChange={(ev) => setIncomeEditing({ ...incomeEditing, description: ev.target.value })} style={inputStyle} />
              </Field>
              <label style={{ display: "flex", alignItems: "center", gap: 8, background: incomeEditing.isFixed ? "rgba(47,122,78,0.12)" : COLORS.paper, border: `1px solid ${incomeEditing.isFixed ? "#2F7A4E" : COLORS.rule}`, borderRadius: 8, padding: "10px 12px", cursor: "pointer" }}>
                <input type="checkbox" checked={!!incomeEditing.isFixed} onChange={(ev) => setIncomeEditing({ ...incomeEditing, isFixed: ev.target.checked })} style={{ width: 16, height: 16, accentColor: "#2F7A4E" }} />
                <span style={{ fontSize: 13, fontWeight: 600, color: COLORS.ink }}>Recebimento fixo — repetir todo mês automaticamente</span>
              </label>
              <div style={{ display: "flex", gap: 10 }}>
                {incomeEditing.id && (
                  <button onClick={() => removeIncome(incomeEditing.id)} style={{ background: COLORS.pendingBg, color: COLORS.pending, border: "none", borderRadius: 10, padding: "13px 16px", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>
                    Excluir
                  </button>
                )}
                <button onClick={saveIncome} style={{ flex: 1, background: "#2F7A4E", color: "#fff", border: "none", borderRadius: 10, padding: "13px 16px", fontWeight: 600, fontSize: 14.5, cursor: "pointer" }}>
                  {incomeEditing.id ? "Salvar alterações" : "Adicionar recebimento"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Goal edit modal */}
      {goalModalOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(31,43,36,0.55)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 50 }} onClick={() => setGoalModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: COLORS.panel, width: "100%", maxWidth: 480, borderRadius: "16px 16px 0 0", padding: 22, maxHeight: "88vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: 18, fontWeight: 600 }}>Editar meta</div>
              <button onClick={() => setGoalModalOpen(false)} style={iconBtnStyle}><X size={18} /></button>
            </div>
            <div style={{ display: "grid", gap: 14 }}>
              <Field label="Valor da meta (€)">
                <input type="text" inputMode="decimal" value={goalDraft.goalAmount} onChange={(ev) => setGoalDraft({ ...goalDraft, goalAmount: ev.target.value })} style={inputStyle} />
              </Field>
              <Field label="Ano alvo">
                <input type="number" value={goalDraft.goalYear} onChange={(ev) => setGoalDraft({ ...goalDraft, goalYear: ev.target.value })} style={inputStyle} />
              </Field>
              <button onClick={saveGoal} style={{ background: COLORS.ink, color: "#fff", border: "none", borderRadius: 10, padding: "13px 16px", fontWeight: 600, fontSize: 14.5, cursor: "pointer" }}>
                Salvar meta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contribution modal */}
      {contribModalOpen && contribEditing && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(31,43,36,0.55)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 50 }} onClick={() => setContribModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: COLORS.panel, width: "100%", maxWidth: 480, borderRadius: "16px 16px 0 0", padding: 22, maxHeight: "88vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: 18, fontWeight: 600 }}>{contribEditing.id ? "Editar aporte" : "Novo aporte"}</div>
              <button onClick={() => setContribModalOpen(false)} style={iconBtnStyle}><X size={18} /></button>
            </div>
            <div style={{ display: "grid", gap: 14 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <Field label="Data">
                  <input type="date" value={contribEditing.date} onChange={(ev) => setContribEditing({ ...contribEditing, date: ev.target.value })} style={inputStyle} />
                </Field>
                <Field label="Valor (€)">
                  <input type="text" inputMode="decimal" placeholder="0,00" value={contribEditing.amount} onChange={(ev) => setContribEditing({ ...contribEditing, amount: ev.target.value })} style={inputStyle} />
                </Field>
              </div>
              <Field label="Observação (opcional)">
                <input type="text" placeholder="ex: Aporte mensal, bônus, venda de ações" value={contribEditing.note} onChange={(ev) => setContribEditing({ ...contribEditing, note: ev.target.value })} style={inputStyle} />
              </Field>
              <div style={{ display: "flex", gap: 10 }}>
                {contribEditing.id && (
                  <button onClick={() => removeContribution(contribEditing.id)} style={{ background: COLORS.pendingBg, color: COLORS.pending, border: "none", borderRadius: 10, padding: "13px 16px", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>
                    Excluir
                  </button>
                )}
                <button onClick={saveContribution} style={{ flex: 1, background: COLORS.ink, color: "#fff", border: "none", borderRadius: 10, padding: "13px 16px", fontWeight: 600, fontSize: 14.5, cursor: "pointer" }}>
                  {contribEditing.id ? "Salvar alterações" : "Adicionar aporte"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BTC purchase modal */}
      {btcModalOpen && btcEditing && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(31,43,36,0.55)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 50 }} onClick={() => setBtcModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: COLORS.panel, width: "100%", maxWidth: 480, borderRadius: "16px 16px 0 0", padding: 22, maxHeight: "88vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: 18, fontWeight: 600 }}>{btcEditing.id ? "Editar compra de BTC" : "Comprar BTC"}</div>
              <button onClick={() => setBtcModalOpen(false)} style={iconBtnStyle}><X size={18} /></button>
            </div>
            <div style={{ display: "grid", gap: 14 }}>
              <Field label="Como você quer registrar o aporte?">
                <div style={{ display: "flex", gap: 10 }}>
                  <StatusOption active={btcEditing.mode === "btc"} label="Em BTC" color={COLORS.gold} bg={COLORS.goldBg} onClick={() => setBtcEditing({ ...btcEditing, mode: "btc" })} />
                  <StatusOption active={btcEditing.mode === "eur"} label="Em €" color={COLORS.gold} bg={COLORS.goldBg} onClick={() => setBtcEditing({ ...btcEditing, mode: "eur" })} />
                </div>
              </Field>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <Field label="Data">
                  <input type="date" value={btcEditing.date} onChange={(ev) => setBtcEditing({ ...btcEditing, date: ev.target.value })} style={inputStyle} />
                </Field>
                {btcEditing.mode === "btc" ? (
                  <Field label="Quantidade de BTC">
                    <input type="text" inputMode="decimal" placeholder="0.00000000" value={btcEditing.btcAmount} onChange={(ev) => setBtcEditing({ ...btcEditing, btcAmount: ev.target.value })} style={inputStyle} />
                  </Field>
                ) : (
                  <Field label="Valor investido (€)">
                    <input type="text" inputMode="decimal" placeholder="0,00" value={btcEditing.eurAmount} onChange={(ev) => setBtcEditing({ ...btcEditing, eurAmount: ev.target.value })} style={inputStyle} />
                  </Field>
                )}
              </div>

              <div style={{ background: COLORS.goldBg, borderRadius: 8, padding: "10px 12px", fontSize: 12.5, color: COLORS.ink }}>
                {btcPrice ? (
                  <>
                    Preço {btcEditing.id ? "atual" : "de hoje"}: <strong>€ {fmtEUR(btcPrice)}</strong> por BTC
                    {btcEditing.mode === "btc" && btcEditing.btcAmount && !isNaN(Number(String(btcEditing.btcAmount).replace(",", "."))) && (
                      <> → equivale a <strong>€ {fmtEUR(Number(String(btcEditing.btcAmount).replace(",", ".")) * btcPrice)}</strong></>
                    )}
                    {btcEditing.mode === "eur" && btcEditing.eurAmount && !isNaN(Number(String(btcEditing.eurAmount).replace(",", "."))) && (
                      <> → equivale a <strong>{fmtBTC(Number(String(btcEditing.eurAmount).replace(",", ".")) / btcPrice)} BTC</strong></>
                    )}
                  </>
                ) : (
                  "Ainda não tenho o preço do dia. Feche este modal, atualize o preço do BTC e tente de novo."
                )}
              </div>

              <Field label="Observação (opcional)">
                <input type="text" placeholder="ex: Aporte mensal em BTC" value={btcEditing.note} onChange={(ev) => setBtcEditing({ ...btcEditing, note: ev.target.value })} style={inputStyle} />
              </Field>

              <div style={{ display: "flex", gap: 10 }}>
                {btcEditing.id && (
                  <button onClick={() => removeBtcTx(btcEditing.id)} style={{ background: COLORS.pendingBg, color: COLORS.pending, border: "none", borderRadius: 10, padding: "13px 16px", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>
                    Excluir
                  </button>
                )}
                <button onClick={saveBtcTx} style={{ flex: 1, background: COLORS.ink, color: "#fff", border: "none", borderRadius: 10, padding: "13px 16px", fontWeight: 600, fontSize: 14.5, cursor: "pointer" }}>
                  {btcEditing.id ? "Salvar alterações" : "Registrar compra"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------
   SMALL COMPONENTS + STYLES
--------------------------------------------------------- */
function AnalysisRow({ name, ticker, ret, note, color }) {
  return (
    <div style={{ border: `1px solid ${COLORS.rule}`, borderLeft: `3px solid ${color}`, borderRadius: 8, padding: "10px 12px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
      <div style={{ flex: 1, minWidth: 140 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: COLORS.ink }}>
          {name} {ticker && <span style={{ color: COLORS.inkMuted, fontWeight: 500 }}>· {ticker}</span>}
        </div>
        {note && <div style={{ fontSize: 11.5, color: COLORS.inkMuted, marginTop: 2 }}>{note}</div>}
      </div>
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, fontSize: 14, color }}>{ret}</div>
    </div>
  );
}

function StatBlock({ label, value, color }) {
  return (
    <div style={{ background: COLORS.paper, border: `1px solid ${COLORS.rule}`, borderRadius: 10, padding: "12px 14px" }}>
      <div style={{ fontSize: 10.5, letterSpacing: "0.05em", textTransform: "uppercase", color: COLORS.inkMuted, marginBottom: 4 }}>{label}</div>
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, fontSize: 17, color }}>{value}</div>
    </div>
  );
}

function SummaryPill({ label, value, color, bg }) {
  const isNegative = Number(value) < 0;
  return (
    <div style={{ background: bg, borderRadius: 10, padding: "8px 14px", minWidth: 108 }}>
      <div style={{ fontSize: 10.5, letterSpacing: "0.06em", textTransform: "uppercase", color: "rgba(239,242,234,0.75)" }}>{label}</div>
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, fontSize: 16, color }}>
        {isNegative ? "-" : ""}R$ {fmtBRL(Math.abs(value))}
      </div>
    </div>
  );
}

function ViewToggleBtn({ active, onClick, icon, label }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: "flex", alignItems: "center", gap: 6, padding: "7px 12px", borderRadius: 7, border: "none",
        background: active ? "#EFF2EA" : "transparent", color: active ? COLORS.ink : "rgba(239,242,234,0.75)",
        fontSize: 12.5, fontWeight: 600, cursor: "pointer",
      }}
    >
      {icon}{label}
    </button>
  );
}

function LegendDot({ color, bg, label }) {
  return (
    <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <span style={{ width: 10, height: 10, borderRadius: 3, background: bg, border: `1.5px solid ${color}` }} />
      {label}
    </span>
  );
}

function Field({ label, children }) {
  return (
    <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: COLORS.inkMuted }}>
      {label}
      {children}
    </label>
  );
}

function StatusOption({ active, label, color, bg, onClick }) {
  return (
    <button type="button" onClick={onClick} style={{ flex: 1, padding: "10px 12px", borderRadius: 8, border: `2px solid ${active ? color : COLORS.rule}`, background: active ? bg : "#fff", color: active ? color : COLORS.inkMuted, fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
      {label}
    </button>
  );
}

const navBtnStyle = {
  background: "rgba(239,242,234,0.12)", border: "1px solid rgba(239,242,234,0.25)", color: "#EFF2EA",
  borderRadius: 8, width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
};

const iconBtnStyle = {
  background: "none", border: "none", color: COLORS.inkMuted, cursor: "pointer", padding: 6,
  display: "flex", alignItems: "center", justifyContent: "center",
};

const inputStyle = {
  border: `1px solid ${COLORS.rule}`, borderRadius: 8, padding: "10px 12px", fontSize: 14,
  fontFamily: "'Inter', sans-serif", color: COLORS.ink, background: "#fff",
};

const thStyle = {
  textAlign: "center", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em",
  padding: "10px 8px", borderBottom: `2px solid ${COLORS.ruleStrong}`, color: COLORS.inkMuted,
};

const tdDayStyle = {
  padding: "8px 10px", borderBottom: `1px solid ${COLORS.rule}`, fontSize: 12.5,
};
