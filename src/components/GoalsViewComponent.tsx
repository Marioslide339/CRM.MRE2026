/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useCallback } from 'react';
import {
  Target,
  TrendingUp,
  Edit3,
  Save,
  X,
  Calendar,
  BarChart3,
  PlusCircle,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ChevronDown,
  PieChart as PieChartIcon,
  DollarSign,
  Percent
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';
import { MonthlyTarget, YearlyGoal, Order, DesignService, Expense, Course } from '../types';
import { toLocalDateStr, getOrderRevenueGroup, formatVNDCurrency } from '../utils/revenueUtils';

interface GoalsViewComponentProps {
  goals: YearlyGoal[];
  onUpdateGoals: (updatedGoals: YearlyGoal[]) => void;
  orders: Order[];
  designs: DesignService[];
  expenses: Expense[];
  courses?: Course[];
}

const MONTH_LABELS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];
const CURRENT_MONTH = new Date().getMonth() + 1;
const CURRENT_YEAR = new Date().getFullYear();

const formatVND = formatVNDCurrency;

const formatCompact = (value: number): string => {
  if (Math.abs(value) >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1).replace('.0', '')}B`;
  return `${(value / 1_000_000).toFixed(0)}M`;
};

const safePercent = (numerator: number, denominator: number): number => {
  if (!denominator || denominator <= 0) return 0;
  return (numerator / denominator) * 100;
};

const getPctColor = (pct: number): string => {
  if (pct >= 80) return 'text-emerald-600';
  if (pct >= 50) return 'text-amber-500';
  return 'text-red-500';
};

const getPctBg = (pct: number): string => {
  if (pct >= 80) return 'bg-emerald-500';
  if (pct >= 50) return 'bg-amber-400';
  return 'bg-red-500';
};

const getPctBgLight = (pct: number): string => {
  if (pct >= 80) return 'bg-emerald-50';
  if (pct >= 50) return 'bg-amber-50';
  return 'bg-red-50';
};

const getStatusBadge = (pct: number | null) => {
  if (pct === null) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500 whitespace-nowrap">
        Chưa phát sinh
      </span>
    );
  }
  if (pct >= 80) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3 h-3" /> Đạt
      </span>
    );
  }
  if (pct >= 50) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 whitespace-nowrap">
        <AlertTriangle className="w-3 h-3" /> Khá
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 text-red-600 whitespace-nowrap">
      <XCircle className="w-3 h-3" /> Chưa đạt
    </span>
  );
};

function createDefaultMonths(): MonthlyTarget[] {
  return Array.from({ length: 12 }, (_, i) => {
    const revenueTarget = 100_000_000;
    const revenueDesignTarget = 55_000_000; // 55%
    const revenueCourseTarget = 30_000_000; // 30%
    const revenueAppTarget = 15_000_000; // 15%
    const expenseAdsTarget = 30_000_000;
    const expenseOtherTarget = 10_000_000;
    const profitTarget = revenueTarget - expenseAdsTarget - expenseOtherTarget;
    return {
      month: i + 1,
      revenueTarget,
      revenueDesignTarget,
      revenueCourseTarget,
      revenueAppTarget,
      expenseAdsTarget,
      expenseStaffTarget: expenseOtherTarget,
      expenseOtherTarget,
      profitTarget,
    };
  });
}

function createDefaultGoal(year: number): YearlyGoal {
  return {
    id: `GOAL${year}`,
    year,
    months: createDefaultMonths(),
  };
}

// ----- Custom Tooltip Components -----
const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl p-3 shadow-lg text-xs">
      <p className="font-bold text-slate-700 mb-1.5">{label}</p>
      {payload.map((entry: any) => (
        <div key={entry.name} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: entry.color }} />
            {entry.name}:
          </span>
          <span className="font-mono font-bold text-slate-800">
            {entry.value !== null && entry.value !== undefined ? formatVND(Number(entry.value)) : 'Chưa phát sinh'}
          </span>
        </div>
      ))}
    </div>
  );
};

const GROUP_COLORS = {
  design: '#F97316', // Orange - Thiết kế giáo dục
  course: '#2563EB', // Blue - Khóa học AI & CN
  app: '#8B5CF6', // Violet - APP & SP số
};

export default function GoalsViewComponent({
  goals,
  onUpdateGoals,
  orders = [],
  designs = [],
  expenses = [],
  courses = []
}: GoalsViewComponentProps) {
  const availableYears = useMemo(() => {
    const years = goals.map(g => g.year);
    if (!years.includes(2026)) years.push(2026);
    if (!years.includes(2027)) years.push(2027);
    return [...new Set(years)].sort((a, b) => b - a);
  }, [goals]);

  // Mặc định năm 2027 khi mở CRM
  const [selectedYear, setSelectedYear] = useState<number>(2027);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<YearlyGoal | null>(null);
  const [showYearDropdown, setShowYearDropdown] = useState(false);
  const [expandedEditMonth, setExpandedEditMonth] = useState<number | null>(1);

  const currentGoal = useMemo(() => {
    return goals.find(g => g.year === selectedYear) || null;
  }, [goals, selectedYear]);

  // Tính toán dữ liệu thực tế cho từng tháng (tách biệt hoàn toàn theo từng năm)
  const months = useMemo(() => {
    if (!currentGoal) return [];

    return currentGoal.months.map(m => {
      const expenseOtherTarget = m.expenseOtherTarget ?? m.expenseStaffTarget ?? 0;
      const computedProfitTarget = m.revenueTarget - m.expenseAdsTarget - expenseOtherTarget;
      const profitTarget = m.profitTarget ?? computedProfitTarget;

      // Giữ nguyên tuyệt đối số liệu lịch sử T1-T5 của năm 2026
      if (selectedYear === 2026 && m.month < 6) {
        return {
          ...m,
          revenueAppTarget: m.revenueAppTarget ?? 0,
          actualRevenueApp: m.actualRevenueApp ?? 0,
          expenseOtherTarget,
          profitTarget,
          hasActual: m.actualRevenue !== undefined
        };
      }

      // Lọc giao dịch phát sinh trong đúng selectedYear & m.month
      const monthOrders = orders.filter(o => {
        if (o.paymentStatus !== 'Đã thanh toán' || o.orderType === 'Gửi lại') return false;
        const d = toLocalDateStr(o.createdAt);
        if (!d) return false;
        const parts = d.split('-');
        return parts.length >= 2 && parseInt(parts[0], 10) === selectedYear && parseInt(parts[1], 10) === m.month;
      });

      const monthDesigns = designs.filter(d => {
        const dateStr = toLocalDateStr(d.createdAt || d.deadline || '');
        if (!dateStr) return false;
        const parts = dateStr.split('-');
        return parts.length >= 2 && parseInt(parts[0], 10) === selectedYear && parseInt(parts[1], 10) === m.month;
      });

      const monthExpenses = expenses.filter(e => {
        const d = toLocalDateStr(e.date);
        if (!d) return false;
        const parts = d.split('-');
        return parts.length >= 2 && parseInt(parts[0], 10) === selectedYear && parseInt(parts[1], 10) === m.month;
      });

      const hasLiveTransactions = monthOrders.length > 0 || monthDesigns.length > 0 || monthExpenses.length > 0;

      if (hasLiveTransactions) {
        let dynamicCourseActual = 0;
        let dynamicAppActual = 0;
        monthOrders.forEach(o => {
          if (getOrderRevenueGroup(o, courses) === 'app') {
            dynamicAppActual += o.price;
          } else {
            dynamicCourseActual += o.price;
          }
        });
        const dynamicDesignActual = monthDesigns.reduce((sum, d) => sum + (d.amount || 0), 0);
        const dynamicRevenueActual = dynamicDesignActual + dynamicCourseActual + dynamicAppActual;

        const dynamicExpenseAds = monthExpenses
          .filter(e => e.category === 'Chi phí quảng cáo')
          .reduce((sum, e) => sum + e.amount, 0);
        const dynamicTotalExpense = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
        const dynamicExpenseOther = dynamicTotalExpense - dynamicExpenseAds;
        const dynamicProfitActual = dynamicRevenueActual - dynamicExpenseAds - dynamicExpenseOther;

        return {
          ...m,
          revenueAppTarget: m.revenueAppTarget ?? 0,
          expenseOtherTarget,
          profitTarget,
          actualRevenue: dynamicRevenueActual,
          actualRevenueDesign: dynamicDesignActual,
          actualRevenueCourse: dynamicCourseActual,
          actualRevenueApp: dynamicAppActual,
          actualExpenseAds: dynamicExpenseAds,
          actualExpenseOther: dynamicExpenseOther,
          actualProfit: dynamicProfitActual,
          hasActual: true
        };
      }

      // Kiểm tra xem người dùng có nhập tay số liệu thực tế trong modal chưa
      const hasManualActual =
        m.actualRevenue !== undefined ||
        m.actualRevenueDesign !== undefined ||
        m.actualRevenueCourse !== undefined ||
        m.actualRevenueApp !== undefined ||
        m.actualExpenseAds !== undefined ||
        m.actualExpenseOther !== undefined ||
        m.actualProfit !== undefined;

      if (hasManualActual) {
        const designAct = m.actualRevenueDesign ?? 0;
        const courseAct = m.actualRevenueCourse ?? 0;
        const appAct = m.actualRevenueApp ?? 0;
        const sumGroups = designAct + courseAct + appAct;
        const totalRevAct = m.actualRevenue !== undefined ? m.actualRevenue : sumGroups;
        const adsAct = m.actualExpenseAds ?? 0;
        const otherAct = m.actualExpenseOther ?? 0;
        const profitAct = m.actualProfit !== undefined ? m.actualProfit : totalRevAct - adsAct - otherAct;

        return {
          ...m,
          revenueAppTarget: m.revenueAppTarget ?? 0,
          expenseOtherTarget,
          profitTarget,
          actualRevenue: totalRevAct,
          actualRevenueDesign: designAct,
          actualRevenueCourse: courseAct,
          actualRevenueApp: appAct,
          actualExpenseAds: adsAct,
          actualExpenseOther: otherAct,
          actualProfit: profitAct,
          hasActual: true
        };
      }

      // Tháng chưa phát sinh dữ liệu
      return {
        ...m,
        revenueAppTarget: m.revenueAppTarget ?? 0,
        expenseOtherTarget,
        profitTarget,
        hasActual: false
      };
    });
  }, [currentGoal, selectedYear, orders, designs, expenses, courses]);

  // Tổng hợp cả năm
  const yearlyTotals = useMemo(() => {
    const revenueTarget = months.reduce((s, m) => s + m.revenueTarget, 0);
    const revenueDesignTarget = months.reduce((s, m) => s + m.revenueDesignTarget, 0);
    const revenueCourseTarget = months.reduce((s, m) => s + m.revenueCourseTarget, 0);
    const revenueAppTarget = months.reduce((s, m) => s + (m.revenueAppTarget || 0), 0);
    const expenseAdsTarget = months.reduce((s, m) => s + m.expenseAdsTarget, 0);
    const expenseOtherTarget = months.reduce((s, m) => s + m.expenseOtherTarget, 0);
    const profitTarget = months.reduce((s, m) => s + m.profitTarget, 0);

    const actualMonths = months.filter(m => m.hasActual);
    const hasAnyActual = actualMonths.length > 0;

    const actualRevenue = actualMonths.reduce((s, m) => s + (m.actualRevenue || 0), 0);
    const actualRevenueDesign = actualMonths.reduce((s, m) => s + (m.actualRevenueDesign || 0), 0);
    const actualRevenueCourse = actualMonths.reduce((s, m) => s + (m.actualRevenueCourse || 0), 0);
    const actualRevenueApp = actualMonths.reduce((s, m) => s + (m.actualRevenueApp || 0), 0);
    const actualExpenseAds = actualMonths.reduce((s, m) => s + (m.actualExpenseAds || 0), 0);
    const actualExpenseOther = actualMonths.reduce((s, m) => s + (m.actualExpenseOther || 0), 0);
    const actualProfit = actualMonths.reduce((s, m) => s + (m.actualProfit || 0), 0);

    const completionRate = safePercent(actualRevenue, revenueTarget);
    const adsToRevenueRatio = safePercent(actualExpenseAds, actualRevenue);
    const profitMargin = safePercent(actualProfit, actualRevenue);
    const remainingToTarget = Math.max(0, revenueTarget - actualRevenue);

    // Dự kiến doanh thu cuối năm dựa trên tiến độ thực tế
    let projectedYearEndRevenue = 0;
    if (hasAnyActual) {
      const elapsedTarget = actualMonths.reduce((s, m) => s + m.revenueTarget, 0);
      if (elapsedTarget > 0) {
        projectedYearEndRevenue = Math.round((actualRevenue / elapsedTarget) * revenueTarget);
      } else {
        projectedYearEndRevenue = Math.round((actualRevenue / actualMonths.length) * 12);
      }
    }

    return {
      hasAnyActual,
      actualMonthsCount: actualMonths.length,
      revenueTarget,
      revenueDesignTarget,
      revenueCourseTarget,
      revenueAppTarget,
      expenseAdsTarget,
      expenseOtherTarget,
      profitTarget,
      actualRevenue,
      actualRevenueDesign,
      actualRevenueCourse,
      actualRevenueApp,
      actualExpenseAds,
      actualExpenseOther,
      actualProfit,
      completionRate,
      adsToRevenueRatio,
      profitMargin,
      remainingToTarget,
      projectedYearEndRevenue
    };
  }, [months]);

  // 1. Line chart: So sánh doanh thu mục tiêu và thực tế theo tháng
  const lineChartData = useMemo(() => {
    return months.map((m, i) => ({
      name: MONTH_LABELS[i],
      'Mục tiêu': m.revenueTarget,
      'Thực đạt': m.hasActual ? (m.actualRevenue ?? 0) : null,
    }));
  }, [months]);

  // 2. Bar chart: So sánh mục tiêu và thực đạt của 3 nhóm doanh thu
  const groupComparisonChartData = useMemo(() => {
    return [
      {
        name: 'Thiết kế giáo dục (55%)',
        'Mục tiêu': yearlyTotals.revenueDesignTarget,
        'Thực đạt': yearlyTotals.actualRevenueDesign,
      },
      {
        name: 'Khóa học AI & CN (30%)',
        'Mục tiêu': yearlyTotals.revenueCourseTarget,
        'Thực đạt': yearlyTotals.actualRevenueCourse,
      },
      {
        name: 'APP & SP số (15%)',
        'Mục tiêu': yearlyTotals.revenueAppTarget,
        'Thực đạt': yearlyTotals.actualRevenueApp,
      }
    ];
  }, [yearlyTotals]);

  // 3. Bar chart: Chi phí quảng cáo và lợi nhuận theo tháng
  const adsAndProfitChartData = useMemo(() => {
    return months.map((m, i) => ({
      name: MONTH_LABELS[i],
      'CP QC Mục tiêu': m.expenseAdsTarget,
      'CP QC Thực': m.hasActual ? (m.actualExpenseAds ?? 0) : 0,
      'LN Mục tiêu': m.profitTarget,
      'LN Thực': m.hasActual ? (m.actualProfit ?? 0) : 0,
    }));
  }, [months]);

  // 4. Pie chart: Cơ cấu doanh thu theo nhóm sản phẩm
  const revenueStructureData = useMemo(() => {
    const items = [
      { name: 'Thiết kế giáo dục', value: yearlyTotals.actualRevenueDesign, color: GROUP_COLORS.design },
      { name: 'Khóa học AI & CN', value: yearlyTotals.actualRevenueCourse, color: GROUP_COLORS.course },
      { name: 'APP & SP số', value: yearlyTotals.actualRevenueApp, color: GROUP_COLORS.app },
    ].filter(item => item.value > 0);
    return items;
  }, [yearlyTotals]);

  // 5. Bar chart: Doanh thu theo quý (Q1 - Q4)
  const quarterlyChartData = useMemo(() => {
    return [1, 2, 3, 4].map(q => {
      const qMonths = months.filter(m => Math.ceil(m.month / 3) === q);
      const target = qMonths.reduce((s, m) => s + m.revenueTarget, 0);
      const actual = qMonths.filter(m => m.hasActual).reduce((s, m) => s + (m.actualRevenue || 0), 0);
      return {
        name: `Quý ${q}`,
        'Mục tiêu': target,
        'Thực đạt': actual,
      };
    });
  }, [months]);

  // Handlers
  const handleCreateDefaultGoal = useCallback(() => {
    const newGoal = createDefaultGoal(selectedYear);
    onUpdateGoals([...goals, newGoal]);
  }, [goals, onUpdateGoals, selectedYear]);

  const handleAddYear = useCallback(() => {
    const nextYear = Math.max(...availableYears, 2027) + 1;
    const newGoal = createDefaultGoal(nextYear);
    onUpdateGoals([...goals, newGoal]);
    setSelectedYear(nextYear);
  }, [goals, onUpdateGoals, availableYears]);

  const handleOpenEdit = useCallback(() => {
    if (!currentGoal) return;
    setEditingGoal(JSON.parse(JSON.stringify(currentGoal)));
    setShowEditModal(true);
  }, [currentGoal]);

  const handleEditFieldChange = useCallback((monthIdx: number, field: keyof MonthlyTarget, value: string) => {
    setEditingGoal(prev => {
      if (!prev) return prev;
      const isActualField = field.startsWith('actual');
      const parsed = value.trim() === '' && isActualField ? undefined : (parseFloat(value.replace(/[^0-9.-]/g, '')) || 0);

      const updatedMonths = prev.months.map((m, i) => {
        if (i !== monthIdx) return m;
        const next: MonthlyTarget = { ...m, [field]: parsed };

        // Khi sửa CP khác mục tiêu thì đồng bộ cả expenseStaffTarget để tương thích ngược
        if (field === 'expenseOtherTarget') {
          next.expenseStaffTarget = typeof parsed === 'number' ? parsed : 0;
        }
        if (field === 'expenseAdsTarget' || field === 'expenseOtherTarget' || field === 'revenueTarget') {
          const otherT = next.expenseOtherTarget ?? next.expenseStaffTarget ?? 0;
          next.profitTarget = (next.revenueTarget || 0) - (next.expenseAdsTarget || 0) - otherT;
        }

        // Nếu sửa 1 nhóm thực đạt thì tự đồng bộ tổng DT thực đạt và LN thực đạt (trừ khi user sửa trực tiếp actualRevenue/actualProfit)
        if (field === 'actualRevenueDesign' || field === 'actualRevenueCourse' || field === 'actualRevenueApp') {
          const d = next.actualRevenueDesign ?? 0;
          const c = next.actualRevenueCourse ?? 0;
          const a = next.actualRevenueApp ?? 0;
          next.actualRevenue = d + c + a;
          next.actualProfit = next.actualRevenue - (next.actualExpenseAds ?? 0) - (next.actualExpenseOther ?? 0);
        } else if (field === 'actualExpenseAds' || field === 'actualExpenseOther') {
          if (next.actualRevenue !== undefined) {
            next.actualProfit = next.actualRevenue - (next.actualExpenseAds ?? 0) - (next.actualExpenseOther ?? 0);
          }
        }

        return next;
      });

      return { ...prev, months: updatedMonths };
    });
  }, []);

  const handleSaveEdit = useCallback(() => {
    if (!editingGoal) return;
    const updatedGoals = goals.map(g => (g.id === editingGoal.id || g.year === editingGoal.year ? editingGoal : g));
    onUpdateGoals(updatedGoals);
    setShowEditModal(false);
    setEditingGoal(null);
  }, [editingGoal, goals, onUpdateGoals]);

  // Empty state
  if (!currentGoal) {
    return (
      <div className="space-y-8 animate-fade-in">
        <div className="flex justify-between items-center bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-secondary font-sans flex items-center gap-2">
              <Target className="w-5 h-5 text-primary" />
              Quản Lý Mục Tiêu
            </h2>
            <p className="text-xs text-slate-500 font-sans">
              Thiết lập và theo dõi mục tiêu doanh thu, chi phí, lợi nhuận hàng tháng.
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary/10 to-accent-orange/10 flex items-center justify-center mb-6 animate-pulse">
            <Target className="w-10 h-10 text-primary" />
          </div>
          <h3 className="text-lg font-bold text-slate-700 mb-2">Chưa có mục tiêu cho năm {selectedYear}</h3>
          <p className="text-sm text-slate-400 mb-8 max-w-md text-center">
            Tạo mục tiêu để theo dõi doanh thu, chi phí và lợi nhuận cho từng tháng trong năm.
          </p>
          <button
            onClick={handleCreateDefaultGoal}
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary to-accent-orange text-white rounded-xl font-bold text-sm shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.03] cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Tạo mục tiêu mặc định cho {selectedYear}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in" id="goals_view_container">
      {/* ───── Header ───── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm" id="goals_page_title">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-secondary font-sans flex items-center gap-2">
            <Target className="w-5 h-5 text-primary" />
            Quản Lý Mục Tiêu Kinh Doanh — Năm {selectedYear}
          </h2>
          <p className="text-xs text-slate-500 font-sans">
            Theo dõi mục tiêu doanh thu 3 nhóm sản phẩm, chi phí quảng cáo, chi phí vận hành và lợi nhuận theo năm.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Year selector */}
          <div className="relative">
            <button
              onClick={() => setShowYearDropdown(!showYearDropdown)}
              className="flex items-center gap-2 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-primary" />
              Năm {selectedYear}
              <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${showYearDropdown ? 'rotate-180' : ''}`} />
            </button>
            {showYearDropdown && (
              <div className="absolute top-full mt-1 right-0 bg-white border border-slate-200 rounded-xl shadow-xl z-30 overflow-hidden min-w-[120px] animate-fade-in">
                {availableYears.map(yr => (
                  <button
                    key={yr}
                    onClick={() => { setSelectedYear(yr); setShowYearDropdown(false); }}
                    className={`w-full text-left px-4 py-2.5 text-sm font-semibold cursor-pointer transition ${
                      yr === selectedYear
                        ? 'bg-primary/10 text-primary'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Năm {yr}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Add year */}
          <button
            onClick={handleAddYear}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-500 hover:text-primary border border-slate-200 rounded-xl hover:border-primary/30 transition cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Thêm năm mới
          </button>

          {/* Edit */}
          <button
            onClick={handleOpenEdit}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-primary to-accent-orange text-white rounded-xl font-bold text-sm shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.03] cursor-pointer"
          >
            <Edit3 className="w-4 h-4" />
            Chỉnh sửa mục tiêu
          </button>
        </div>
      </div>

      {/* ───── 5 Main KPI Cards ───── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4" id="ytd_summary_cards">
        <SummaryCard
          label="TỔNG DOANH THU"
          target={yearlyTotals.revenueTarget}
          actual={yearlyTotals.actualRevenue}
          pct={Math.round(yearlyTotals.completionRate)}
          icon={<TrendingUp className="w-4 h-4" />}
          hasData={yearlyTotals.hasAnyActual}
        />
        <SummaryCard
          label="DT THIẾT KẾ GIÁO DỤC (55%)"
          target={yearlyTotals.revenueDesignTarget}
          actual={yearlyTotals.actualRevenueDesign}
          pct={Math.round(safePercent(yearlyTotals.actualRevenueDesign, yearlyTotals.revenueDesignTarget))}
          icon={<Target className="w-4 h-4" />}
          hasData={yearlyTotals.hasAnyActual}
        />
        <SummaryCard
          label="DT KHÓA HỌC AI & CN (30%)"
          target={yearlyTotals.revenueCourseTarget}
          actual={yearlyTotals.actualRevenueCourse}
          pct={Math.round(safePercent(yearlyTotals.actualRevenueCourse, yearlyTotals.revenueCourseTarget))}
          icon={<BarChart3 className="w-4 h-4" />}
          hasData={yearlyTotals.hasAnyActual}
        />
        <SummaryCard
          label="DT APP & SẢN PHẨM SỐ (15%)"
          target={yearlyTotals.revenueAppTarget}
          actual={yearlyTotals.actualRevenueApp}
          pct={Math.round(safePercent(yearlyTotals.actualRevenueApp, yearlyTotals.revenueAppTarget))}
          icon={<BarChart3 className="w-4 h-4" />}
          hasData={yearlyTotals.hasAnyActual}
        />
        <SummaryCard
          label="LỢI NHUẬN MỤC TIÊU"
          target={yearlyTotals.profitTarget}
          actual={yearlyTotals.actualProfit}
          pct={Math.round(safePercent(yearlyTotals.actualProfit, yearlyTotals.profitTarget))}
          icon={<DollarSign className="w-4 h-4" />}
          hasData={yearlyTotals.hasAnyActual}
        />
      </div>

      {/* ───── 5 Supplementary Financial Indicators ───── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4" id="goals_supplementary_kpis">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Tỷ lệ hoàn thành DT</span>
            <Percent className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <p className={`text-lg font-bold font-mono ${yearlyTotals.hasAnyActual ? getPctColor(yearlyTotals.completionRate) : 'text-slate-400'}`}>
            {yearlyTotals.hasAnyActual ? `${yearlyTotals.completionRate.toFixed(1)}%` : '0%'}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">Thực đạt / Mục tiêu năm</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Tỷ lệ CP QC / DT</span>
            <Percent className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <p className="text-lg font-bold font-mono text-slate-800">
            {yearlyTotals.actualRevenue > 0 ? `${yearlyTotals.adsToRevenueRatio.toFixed(1)}%` : '0%'}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Định mức mục tiêu: {yearlyTotals.revenueTarget > 0 ? `${((yearlyTotals.expenseAdsTarget / yearlyTotals.revenueTarget) * 100).toFixed(0)}%` : '30%'}
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Biên lợi nhuận</span>
            <TrendingUp className="w-3.5 h-3.5 text-indigo-500" />
          </div>
          <p className={`text-lg font-bold font-mono ${yearlyTotals.actualProfit >= 0 ? 'text-indigo-600' : 'text-red-500'}`}>
            {yearlyTotals.actualRevenue > 0 ? `${yearlyTotals.profitMargin.toFixed(1)}%` : '0%'}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Mục tiêu: {yearlyTotals.revenueTarget > 0 ? `${((yearlyTotals.profitTarget / yearlyTotals.revenueTarget) * 100).toFixed(0)}%` : '60%'}
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Còn thiếu đạt mục tiêu</span>
            <Target className="w-3.5 h-3.5 text-rose-500" />
          </div>
          <p className="text-lg font-bold font-mono text-slate-800">
            {formatVND(yearlyTotals.remainingToTarget)}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">Mục tiêu trừ thực đạt</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Dự kiến DT cuối năm</span>
            <TrendingUp className="w-3.5 h-3.5 text-primary" />
          </div>
          <p className="text-lg font-bold font-mono text-primary">
            {yearlyTotals.hasAnyActual ? formatVND(yearlyTotals.projectedYearEndRevenue) : '0 đ'}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">
            {yearlyTotals.hasAnyActual ? `Theo tiến độ ${yearlyTotals.actualMonthsCount} tháng` : 'Chưa phát sinh dữ liệu'}
          </p>
        </div>
      </div>

      {/* ───── Charts Row 1: Revenue Line & 3 Groups Bar ───── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="goals_charts_section">
        {/* 1. Line Chart: Mục tiêu vs Thực đạt theo tháng */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 transition-shadow hover:shadow-md">
          <h3 className="text-sm font-bold text-secondary mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            Doanh Thu Mục Tiêu vs Thực Tế Theo Tháng ({selectedYear})
          </h3>
          <ResponsiveContainer width="100%" height={290}>
            <LineChart data={lineChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={formatCompact} width={55} />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, fontWeight: 600 }} iconType="plainline" />
              <Line
                type="monotone"
                dataKey="Mục tiêu"
                stroke="#FF3B30"
                strokeWidth={2}
                strokeDasharray="8 4"
                dot={{ r: 3, fill: '#FF3B30', strokeWidth: 0 }}
                activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
              />
              <Line
                type="monotone"
                dataKey="Thực đạt"
                stroke="#10b981"
                strokeWidth={2.5}
                dot={{ r: 3, fill: '#10b981', strokeWidth: 0 }}
                activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
                connectNulls={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* 2. Bar Chart: So sánh mục tiêu & thực đạt của 3 nhóm doanh thu */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 transition-shadow hover:shadow-md">
          <h3 className="text-sm font-bold text-secondary mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" />
            So Sánh 3 Nhóm Doanh Thu: Mục Tiêu vs Thực Đạt ({selectedYear})
          </h3>
          <ResponsiveContainer width="100%" height={290}>
            <BarChart data={groupComparisonChartData} barCategoryGap="24%">
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={formatCompact} width={55} />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11, fontWeight: 600 }} />
              <Bar dataKey="Mục tiêu" fill="#94A3B8" radius={[4, 4, 0, 0]} opacity={0.45} />
              <Bar dataKey="Thực đạt" fill="#2563EB" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ───── Charts Row 2: Ads & Profit, Structure Donut, Quarterly ───── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="goals_charts_secondary">
        {/* 3. Chi phí quảng cáo và lợi nhuận */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 transition-shadow hover:shadow-md">
          <h3 className="text-sm font-bold text-secondary mb-4 flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-primary" />
            Chi Phí Quảng Cáo & Lợi Nhuận ({selectedYear})
          </h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={adsAndProfitChartData} barCategoryGap="15%">
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={formatCompact} width={50} />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11, fontWeight: 600 }} />
              <Bar dataKey="CP QC Mục tiêu" fill="#FCA5A5" radius={[3, 3, 0, 0]} />
              <Bar dataKey="CP QC Thực" fill="#EF4444" radius={[3, 3, 0, 0]} />
              <Bar dataKey="LN Mục tiêu" fill="#A7F3D0" radius={[3, 3, 0, 0]} />
              <Bar dataKey="LN Thực" fill="#10B981" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* 4. Cơ cấu doanh thu theo nhóm sản phẩm */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 transition-shadow hover:shadow-md flex flex-col justify-between">
          <h3 className="text-sm font-bold text-secondary mb-2 flex items-center gap-2">
            <PieChartIcon className="w-4 h-4 text-primary" />
            Cơ Cấu Doanh Thu Thực Tế ({selectedYear})
          </h3>
          <div className="h-[200px] flex items-center justify-center">
            {revenueStructureData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={revenueStructureData}
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={76}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {revenueStructureData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: any) => [formatVND(Number(v)), 'Doanh thu']} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center px-4">
                <p className="text-xs font-semibold text-slate-400">Chưa phát sinh doanh thu thực tế</p>
                <p className="text-[11px] text-slate-400 mt-1">Tỷ trọng mục tiêu: 55% Thiết kế • 30% Khóa học • 15% APP</p>
              </div>
            )}
          </div>
          <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-600"><span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: GROUP_COLORS.design }} />Thiết kế giáo dục</span>
              <span className="font-mono font-semibold text-slate-800">{formatVND(yearlyTotals.actualRevenueDesign)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-600"><span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: GROUP_COLORS.course }} />Khóa học AI & CN</span>
              <span className="font-mono font-semibold text-slate-800">{formatVND(yearlyTotals.actualRevenueCourse)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-600"><span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: GROUP_COLORS.app }} />APP & Sản phẩm số</span>
              <span className="font-mono font-semibold text-slate-800">{formatVND(yearlyTotals.actualRevenueApp)}</span>
            </div>
          </div>
        </div>

        {/* 5. Doanh thu theo quý */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 transition-shadow hover:shadow-md">
          <h3 className="text-sm font-bold text-secondary mb-4 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            Doanh Thu Theo Quý ({selectedYear})
          </h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={quarterlyChartData} barCategoryGap="24%">
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={formatCompact} width={50} />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11, fontWeight: 600 }} />
              <Bar dataKey="Mục tiêu" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Thực đạt" fill="#10B981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ───── Monthly Detail Table ───── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden" id="goals_monthly_table">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-secondary flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            Chi Tiết Mục Tiêu Theo Tháng — {selectedYear}
          </h3>
        </div>
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200">
                <th className="text-left px-3 py-3 font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">Tháng</th>
                <th className="text-right px-3 py-3 font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">DT Mục tiêu</th>
                <th className="text-right px-3 py-3 font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">DT Thực đạt</th>
                <th className="text-center px-3 py-3 font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap min-w-[115px]">% Đạt</th>
                <th className="text-right px-3 py-3 font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">CP QC Mục tiêu</th>
                <th className="text-right px-3 py-3 font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">CP QC Thực</th>
                <th className="text-right px-3 py-3 font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">CP QC/DT</th>
                <th className="text-right px-3 py-3 font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">CP Khác Mục tiêu</th>
                <th className="text-right px-3 py-3 font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">CP Khác Thực</th>
                <th className="text-right px-3 py-3 font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">LN Mục tiêu</th>
                <th className="text-right px-3 py-3 font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">LN Thực</th>
                <th className="text-right px-3 py-3 font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">Biên LN</th>
                <th className="text-center px-3 py-3 font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {months.map((m, idx) => {
                const hasActual = m.hasActual;
                const revActual = m.actualRevenue ?? 0;
                const adsActual = m.actualExpenseAds ?? 0;
                const otherActual = m.actualExpenseOther ?? 0;
                const profitActual = m.actualProfit ?? 0;

                const pct = hasActual && m.revenueTarget > 0 ? Math.round(safePercent(revActual, m.revenueTarget)) : null;
                const clampedPct = pct !== null ? Math.min(pct, 100) : 0;
                const adsRatio = hasActual && revActual > 0 ? safePercent(adsActual, revActual) : null;
                const marginPct = hasActual && revActual > 0 ? safePercent(profitActual, revActual) : null;
                const isCurrentRow = selectedYear === CURRENT_YEAR && m.month === CURRENT_MONTH;

                return (
                  <tr
                    key={m.month}
                    className={`border-b border-slate-50 transition-colors duration-150 hover:bg-primary/[0.03] ${
                      idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'
                    } ${isCurrentRow ? 'ring-1 ring-primary/20 ring-inset' : ''}`}
                  >
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className={`font-bold ${isCurrentRow ? 'text-primary' : 'text-slate-700'}`}>
                        {MONTH_LABELS[m.month - 1]}
                      </span>
                      {isCurrentRow && (
                        <span className="ml-1.5 text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-bold">Hiện tại</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-semibold text-slate-700 whitespace-nowrap">{formatVND(m.revenueTarget)}</td>
                    <td className="px-3 py-3 text-right font-mono font-semibold whitespace-nowrap">
                      {hasActual ? <span className="text-slate-800">{formatVND(revActual)}</span> : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-3 py-3">
                      {pct !== null ? (
                        <div className="flex items-center gap-1.5">
                          <div className="flex-1 h-2 rounded-full bg-gray-200 overflow-hidden">
                            <div style={{ width: `${clampedPct}%` }} className={`h-2 rounded-full transition-all duration-500 ${getPctBg(pct)}`} />
                          </div>
                          <span className={`font-bold font-mono text-xs min-w-[34px] text-right ${getPctColor(pct)}`}>{pct}%</span>
                        </div>
                      ) : (
                        <span className="text-slate-300 text-center block">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-semibold text-slate-700 whitespace-nowrap">{formatVND(m.expenseAdsTarget)}</td>
                    <td className="px-3 py-3 text-right font-mono font-semibold whitespace-nowrap">
                      {hasActual && m.actualExpenseAds !== undefined ? <span className="text-slate-800">{formatVND(adsActual)}</span> : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-3 py-3 text-right font-mono whitespace-nowrap">
                      {adsRatio !== null ? <span className="text-slate-700 font-semibold">{adsRatio.toFixed(1)}%</span> : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-semibold text-slate-700 whitespace-nowrap">{formatVND(m.expenseOtherTarget)}</td>
                    <td className="px-3 py-3 text-right font-mono font-semibold whitespace-nowrap">
                      {hasActual && m.actualExpenseOther !== undefined ? <span className="text-slate-800">{formatVND(otherActual)}</span> : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-semibold text-slate-700 whitespace-nowrap">{formatVND(m.profitTarget)}</td>
                    <td className="px-3 py-3 text-right font-mono font-semibold whitespace-nowrap">
                      {hasActual && m.actualProfit !== undefined ? (
                        <span className={profitActual >= 0 ? 'text-emerald-600' : 'text-red-500'}>{formatVND(profitActual)}</span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right font-mono whitespace-nowrap">
                      {marginPct !== null ? (
                        <span className={`font-semibold ${marginPct >= 0 ? 'text-indigo-600' : 'text-red-500'}`}>{marginPct.toFixed(1)}%</span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <div className="flex justify-center">{getStatusBadge(pct)}</div>
                    </td>
                  </tr>
                );
              })}

              {/* Totals row */}
              <tr className="bg-gradient-to-r from-slate-100 to-slate-50 border-t-2 border-slate-200 font-bold">
                <td className="px-3 py-3 text-slate-800 uppercase tracking-wider whitespace-nowrap">Tổng năm</td>
                <td className="px-3 py-3 text-right font-mono text-slate-800 whitespace-nowrap">{formatVND(yearlyTotals.revenueTarget)}</td>
                <td className="px-3 py-3 text-right font-mono text-slate-800 whitespace-nowrap">
                  {yearlyTotals.hasAnyActual ? formatVND(yearlyTotals.actualRevenue) : '0 đ'}
                </td>
                <td className="px-3 py-3">
                  {yearlyTotals.revenueTarget > 0 ? (
                    <div className="flex items-center gap-1.5">
                      <div className="flex-1 h-2 rounded-full bg-gray-200 overflow-hidden">
                        <div
                          style={{ width: `${Math.min(Math.round(yearlyTotals.completionRate), 100)}%` }}
                          className={`h-2 rounded-full transition-all duration-500 ${getPctBg(yearlyTotals.completionRate)}`}
                        />
                      </div>
                      <span className={`font-bold font-mono text-xs min-w-[34px] text-right ${getPctColor(yearlyTotals.completionRate)}`}>
                        {Math.round(yearlyTotals.completionRate)}%
                      </span>
                    </div>
                  ) : <span className="text-slate-300 text-center block">—</span>}
                </td>
                <td className="px-3 py-3 text-right font-mono text-slate-800 whitespace-nowrap">{formatVND(yearlyTotals.expenseAdsTarget)}</td>
                <td className="px-3 py-3 text-right font-mono text-slate-800 whitespace-nowrap">{formatVND(yearlyTotals.actualExpenseAds)}</td>
                <td className="px-3 py-3 text-right font-mono text-slate-800 whitespace-nowrap">
                  {yearlyTotals.actualRevenue > 0 ? `${yearlyTotals.adsToRevenueRatio.toFixed(1)}%` : '—'}
                </td>
                <td className="px-3 py-3 text-right font-mono text-slate-800 whitespace-nowrap">{formatVND(yearlyTotals.expenseOtherTarget)}</td>
                <td className="px-3 py-3 text-right font-mono text-slate-800 whitespace-nowrap">{formatVND(yearlyTotals.actualExpenseOther)}</td>
                <td className="px-3 py-3 text-right font-mono text-slate-800 whitespace-nowrap">{formatVND(yearlyTotals.profitTarget)}</td>
                <td className="px-3 py-3 text-right font-mono text-slate-800 whitespace-nowrap">{formatVND(yearlyTotals.actualProfit)}</td>
                <td className="px-3 py-3 text-right font-mono text-slate-800 whitespace-nowrap">
                  {yearlyTotals.actualRevenue > 0 ? `${yearlyTotals.profitMargin.toFixed(1)}%` : '—'}
                </td>
                <td className="px-3 py-3 text-center">
                  <div className="flex justify-center">
                    {yearlyTotals.hasAnyActual
                      ? getStatusBadge(Math.round(yearlyTotals.completionRate))
                      : getStatusBadge(null)}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Mobile card list */}
        <div className="block md:hidden p-4 space-y-3" id="goals_monthly_cards_mobile">
          {months.map(m => {
            const hasActual = m.hasActual;
            const pct = hasActual && m.revenueTarget > 0 ? Math.round(safePercent(m.actualRevenue || 0, m.revenueTarget)) : null;
            const clampedPct = pct !== null ? Math.min(pct, 100) : 0;
            const isCurrentRow = selectedYear === CURRENT_YEAR && m.month === CURRENT_MONTH;
            return (
              <div
                key={m.month}
                className={`p-4 rounded-xl border border-slate-200 space-y-3 bg-white ${isCurrentRow ? 'ring-2 ring-primary/20' : ''}`}
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="font-bold text-slate-700 text-sm">
                    Tháng {m.month} {isCurrentRow ? '(Hiện tại)' : ''}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {getStatusBadge(pct)}
                    {pct !== null && <span className={`font-bold font-mono text-xs ${getPctColor(pct)}`}>{pct}%</span>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px]">DT Mục tiêu:</span>
                    <span className="font-semibold text-slate-700 font-mono">{formatVND(m.revenueTarget)}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">DT Thực đạt:</span>
                    <span className="font-semibold text-slate-800 font-mono">{hasActual ? formatVND(m.actualRevenue || 0) : '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">CP QC Mục tiêu:</span>
                    <span className="font-semibold text-slate-700 font-mono">{formatVND(m.expenseAdsTarget)}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">CP QC Thực:</span>
                    <span className="font-semibold text-slate-800 font-mono">{hasActual ? formatVND(m.actualExpenseAds || 0) : '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">CP Khác Mục tiêu:</span>
                    <span className="font-semibold text-slate-700 font-mono">{formatVND(m.expenseOtherTarget)}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">CP Khác Thực:</span>
                    <span className="font-semibold text-slate-800 font-mono">{hasActual ? formatVND(m.actualExpenseOther || 0) : '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">LN Mục tiêu:</span>
                    <span className="font-semibold text-slate-700 font-mono">{formatVND(m.profitTarget)}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">LN Thực:</span>
                    <span className={`font-semibold font-mono ${hasActual && (m.actualProfit || 0) < 0 ? 'text-red-500' : 'text-slate-800'}`}>
                      {hasActual ? formatVND(m.actualProfit || 0) : '—'}
                    </span>
                  </div>
                </div>

                {pct !== null && (
                  <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                    <div style={{ width: `${clampedPct}%` }} className={`h-1.5 rounded-full ${getPctBg(pct)}`} />
                  </div>
                )}
              </div>
            );
          })}

          <div className="p-4 rounded-xl bg-slate-900 text-white space-y-3 shadow-md" id="goals_total_card_mobile">
            <div className="font-bold text-sm border-b border-slate-800 pb-2 flex justify-between">
              <span>TỔNG CỘNG CẢ NĂM</span>
              <span className="text-xs text-primary font-mono font-bold">
                {yearlyTotals.revenueTarget > 0 ? `${Math.round(yearlyTotals.completionRate)}%` : '—'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px]">Tổng DT Mục tiêu:</span>
                <span className="font-semibold text-slate-200 font-mono">{formatVND(yearlyTotals.revenueTarget)}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Tổng DT Thực đạt:</span>
                <span className="font-semibold text-emerald-400 font-mono">{formatVND(yearlyTotals.actualRevenue)}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Tổng CP QC Mục tiêu:</span>
                <span className="font-semibold text-slate-200 font-mono">{formatVND(yearlyTotals.expenseAdsTarget)}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Tổng CP Khác Mục tiêu:</span>
                <span className="font-semibold text-slate-200 font-mono">{formatVND(yearlyTotals.expenseOtherTarget)}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Tổng LN Mục tiêu:</span>
                <span className="font-semibold text-slate-200 font-mono">{formatVND(yearlyTotals.profitTarget)}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Tổng LN Thực đạt:</span>
                <span className={`font-semibold font-mono ${yearlyTotals.actualProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {formatVND(yearlyTotals.actualProfit)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ───── Edit Modal ───── */}
      {showEditModal && editingGoal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-8 pb-8 overflow-y-auto" id="goals_edit_modal_overlay">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm animate-fade-in"
            onClick={() => { setShowEditModal(false); setEditingGoal(null); }}
          />
          <div className="relative bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-[95vw] xl:max-w-7xl mx-4 animate-fade-in z-10">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-primary to-accent-orange rounded-t-2xl">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Edit3 className="w-5 h-5" />
                Chỉnh Sửa Mục Tiêu — Năm {editingGoal.year}
              </h3>
              <button
                onClick={() => { setShowEditModal(false); setEditingGoal(null); }}
                className="p-1.5 hover:bg-white/20 rounded-lg transition cursor-pointer"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>

            <div className="hidden md:block p-5 overflow-x-auto max-h-[70vh]">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="text-left px-2 py-2 font-bold text-slate-500 uppercase tracking-wider">Tháng</th>
                    <th className="text-center px-2 py-2 font-bold text-slate-500 uppercase tracking-wider">DT Tổng<br/>Mục tiêu</th>
                    <th className="text-center px-2 py-2 font-bold text-slate-500 uppercase tracking-wider">DT Thiết kế<br/>Mục tiêu</th>
                    <th className="text-center px-2 py-2 font-bold text-slate-500 uppercase tracking-wider">DT Khóa học<br/>Mục tiêu</th>
                    <th className="text-center px-2 py-2 font-bold text-slate-500 uppercase tracking-wider">DT APP & SP<br/>Mục tiêu</th>
                    <th className="text-center px-2 py-2 font-bold text-slate-500 uppercase tracking-wider">CP QC<br/>Mục tiêu</th>
                    <th className="text-center px-2 py-2 font-bold text-slate-500 uppercase tracking-wider">CP Khác<br/>Mục tiêu</th>
                    <th className="text-center px-2 py-2 font-bold text-slate-500 uppercase tracking-wider">LN<br/>Mục tiêu</th>
                    <th className="text-center px-2 py-2 font-bold text-primary uppercase tracking-wider border-l-2 border-primary/20">DT Thực</th>
                    <th className="text-center px-2 py-2 font-bold text-primary uppercase tracking-wider">TK Thực</th>
                    <th className="text-center px-2 py-2 font-bold text-primary uppercase tracking-wider">KH Thực</th>
                    <th className="text-center px-2 py-2 font-bold text-primary uppercase tracking-wider">APP Thực</th>
                    <th className="text-center px-2 py-2 font-bold text-primary uppercase tracking-wider">CP QC Thực</th>
                    <th className="text-center px-2 py-2 font-bold text-primary uppercase tracking-wider">CP Khác Thực</th>
                    <th className="text-center px-2 py-2 font-bold text-primary uppercase tracking-wider">LN Thực</th>
                  </tr>
                </thead>
                <tbody>
                  {editingGoal.months.map((m, idx) => (
                    <tr key={m.month} className={`border-b border-slate-100 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/30'}`}>
                      <td className="px-2 py-2 font-bold text-slate-700">{MONTH_LABELS[m.month - 1]}</td>
                      {(['revenueTarget', 'revenueDesignTarget', 'revenueCourseTarget', 'revenueAppTarget', 'expenseAdsTarget', 'expenseOtherTarget', 'profitTarget'] as const).map(field => {
                        const val = field === 'expenseOtherTarget' ? (m.expenseOtherTarget ?? m.expenseStaffTarget ?? 0) : (m[field] ?? 0);
                        return (
                          <td key={field} className="px-1 py-1.5">
                            <input
                              type="number"
                              value={val}
                              onChange={e => handleEditFieldChange(idx, field, e.target.value)}
                              className="w-24 text-right bg-slate-50 border border-slate-200 rounded-lg px-1.5 py-1 text-xs font-mono text-slate-700 focus:ring-2 focus:ring-primary/30 outline-none"
                            />
                          </td>
                        );
                      })}
                      {(['actualRevenue', 'actualRevenueDesign', 'actualRevenueCourse', 'actualRevenueApp', 'actualExpenseAds', 'actualExpenseOther', 'actualProfit'] as const).map((field, fIdx) => (
                        <td key={field} className={`px-1 py-1.5 ${fIdx === 0 ? 'border-l-2 border-primary/20' : ''}`}>
                          <input
                            type="number"
                            value={m[field] ?? ''}
                            onChange={e => handleEditFieldChange(idx, field, e.target.value)}
                            placeholder="—"
                            className="w-24 text-right bg-primary/[0.03] border border-primary/15 rounded-lg px-1.5 py-1 text-xs font-mono text-slate-700 focus:ring-2 focus:ring-primary/30 outline-none placeholder:text-slate-300"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Modal Body */}
            <div className="block md:hidden p-4 max-h-[60vh] overflow-y-auto space-y-2 bg-slate-50" id="goals_edit_accordion_mobile">
              {editingGoal.months.map((m, idx) => {
                const isOpen = expandedEditMonth === m.month;
                return (
                  <div key={m.month} className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
                    <button
                      onClick={() => setExpandedEditMonth(isOpen ? null : m.month)}
                      className="w-full flex items-center justify-between p-3.5 bg-slate-50 hover:bg-slate-100 transition text-left cursor-pointer"
                    >
                      <span className="font-bold text-slate-700 text-xs">
                        Tháng {m.month} ({MONTH_LABELS[m.month - 1]})
                      </span>
                      <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {isOpen && (
                      <div className="p-4 space-y-4 bg-white animate-fade-in text-[11px]">
                        <div className="space-y-3">
                          <h4 className="font-bold text-primary border-b border-primary/10 pb-1 uppercase tracking-wide text-[10px]">Chỉ tiêu mục tiêu</h4>
                          <div className="grid grid-cols-2 gap-3">
                            {[
                              { key: 'revenueTarget' as const, label: 'DT Tổng' },
                              { key: 'revenueDesignTarget' as const, label: 'DT Thiết kế' },
                              { key: 'revenueCourseTarget' as const, label: 'DT Khóa học' },
                              { key: 'revenueAppTarget' as const, label: 'DT APP & SP số' },
                              { key: 'expenseAdsTarget' as const, label: 'CP Quảng cáo' },
                              { key: 'expenseOtherTarget' as const, label: 'CP Khác' },
                              { key: 'profitTarget' as const, label: 'Lợi nhuận' },
                            ].map(item => (
                              <div key={item.key}>
                                <label className="text-slate-400 block mb-1">{item.label}:</label>
                                <input
                                  type="number"
                                  value={item.key === 'expenseOtherTarget' ? (m.expenseOtherTarget ?? m.expenseStaffTarget ?? 0) : (m[item.key] ?? 0)}
                                  onChange={e => handleEditFieldChange(idx, item.key, e.target.value)}
                                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono text-slate-700 outline-none"
                                />
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-3 pt-2">
                          <h4 className="font-bold text-emerald-600 border-b border-emerald-500/10 pb-1 uppercase tracking-wide text-[10px]">Số liệu thực đạt</h4>
                          <div className="grid grid-cols-2 gap-3">
                            {[
                              { key: 'actualRevenue' as const, label: 'DT Thực' },
                              { key: 'actualRevenueDesign' as const, label: 'TK Thực' },
                              { key: 'actualRevenueCourse' as const, label: 'KH Thực' },
                              { key: 'actualRevenueApp' as const, label: 'APP Thực' },
                              { key: 'actualExpenseAds' as const, label: 'CP QC Thực' },
                              { key: 'actualExpenseOther' as const, label: 'CP Khác Thực' },
                              { key: 'actualProfit' as const, label: 'LN Thực' },
                            ].map(item => (
                              <div key={item.key}>
                                <label className="text-slate-400 block mb-1">{item.label}:</label>
                                <input
                                  type="number"
                                  value={m[item.key] ?? ''}
                                  onChange={e => handleEditFieldChange(idx, item.key, e.target.value)}
                                  placeholder="—"
                                  className="w-full p-2 bg-emerald-50/10 border border-emerald-500/15 rounded-lg text-sm font-mono text-slate-700 outline-none"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50/50 rounded-b-2xl">
              <button
                onClick={() => { setShowEditModal(false); setEditingGoal(null); }}
                className="px-5 py-2.5 text-sm font-bold text-slate-500 hover:text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-100 transition cursor-pointer"
              >
                Huỷ bỏ
              </button>
              <button
                onClick={handleSaveEdit}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-primary to-accent-orange text-white rounded-xl font-bold text-sm shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.03] cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Lưu thay đổi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ===== Sub-component: Summary Card =====
interface SummaryCardProps {
  label: string;
  target: number;
  actual: number;
  pct: number;
  icon: React.ReactNode;
  hasData: boolean;
}

function SummaryCard({ label, target, actual, pct, icon, hasData }: SummaryCardProps) {
  const clampedPct = Math.min(Math.max(pct, 0), 100);
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between transition-shadow hover:shadow-md group">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-sans leading-tight">
          {label}
        </span>
        <div className={`p-2 rounded-xl transition-colors ${getPctBgLight(pct)}`}>
          {icon}
        </div>
      </div>

      <div className="mb-1">
        <span className="text-[10px] text-slate-400">Mục tiêu:</span>
        <p className="text-sm font-bold font-mono text-slate-700 tracking-tight">{formatVND(target)}</p>
      </div>

      <div className="mb-3">
        <span className="text-[10px] text-slate-400">Thực đạt:</span>
        <p className="text-sm font-bold font-mono tracking-tight">
          {hasData ? (
            <span className={pct >= 80 ? 'text-emerald-600' : pct >= 50 ? 'text-amber-500' : 'text-red-500'}>
              {formatVND(actual)}
            </span>
          ) : (
            <span className="text-slate-400 font-sans text-xs font-medium">Chưa phát sinh</span>
          )}
        </p>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] text-slate-400">Hoàn thành</span>
          <span className={`text-xs font-bold font-mono ${hasData ? getPctColor(pct) : 'text-slate-400'}`}>
            {hasData ? `${pct}%` : '—'}
          </span>
        </div>
        <div className="h-2 rounded-full bg-gray-200 overflow-hidden">
          <div
            style={{ width: `${hasData ? clampedPct : 0}%` }}
            className={`h-2 rounded-full transition-all duration-700 ease-out ${getPctBg(pct)}`}
          />
        </div>
      </div>
    </div>
  );
}
