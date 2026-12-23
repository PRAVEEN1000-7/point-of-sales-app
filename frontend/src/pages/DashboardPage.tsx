import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Area,
  AreaChart,
} from "recharts";
import {
  IndianRupee,
  ShoppingBag,
  Trophy,
  CalendarDays,
  TrendingUp,
} from "lucide-react";
import { api, errorMessage } from "../api/client";
import { formatCurrency, formatDate } from "../lib/format";
import type { DashboardSummary } from "../types";
import { Spinner } from "../components/ui";
import { useToast } from "../components/Toast";

const BAR_COLORS = ["#b45309", "#cf8248", "#dba06a", "#e9c29a", "#f3dcc4"];

function StatCard({
  icon,
  label,
  value,
  sub,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  accent: string;
}) {
  return (
    <div className="animate-fade-in rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium text-stone-500">{label}</p>
          <p className="mt-2 truncate font-display text-2xl font-bold text-stone-800">{value}</p>
          {sub && <p className="mt-1 truncate text-xs text-stone-400">{sub}</p>}
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accent}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const { notify } = useToast();

  useEffect(() => {
    api
      .get<DashboardSummary>("/api/dashboard/summary")
      .then((res) => setData(res.data))
      .catch((err) => notify(errorMessage(err), "error"))
      .finally(() => setLoading(false));
  }, [notify]);

  if (loading) return <Spinner label="Loading dashboard…" />;
  if (!data) return null;

  const weekData = data.sales_last_7_days.map((d) => ({
    label: new Date(`${d.date}T00:00:00`).toLocaleDateString("en-IN", {
      weekday: "short",
    }),
    amount: Number(d.amount),
    orders: d.orders,
  }));

  const topData = data.top_products.map((p) => ({ name: p.name, quantity: p.quantity }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold text-stone-800">Dashboard</h1>
        <p className="mt-1 text-sm text-stone-500">
          A quick view of today's performance and recent trends.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<IndianRupee className="h-5 w-5 text-crust-700" />}
          label="Today's Sales"
          value={formatCurrency(data.todays_sales)}
          sub={`All-time: ${formatCurrency(data.total_sales)}`}
          accent="bg-crust-100"
        />
        <StatCard
          icon={<ShoppingBag className="h-5 w-5 text-emerald-700" />}
          label="Today's Orders"
          value={String(data.todays_orders)}
          sub={`All-time: ${data.total_orders} bills`}
          accent="bg-emerald-100"
        />
        <StatCard
          icon={<Trophy className="h-5 w-5 text-amber-600" />}
          label="Most Sold Product"
          value={data.most_sold_product ?? "—"}
          sub={data.most_sold_product ? `${data.most_sold_quantity} units sold` : "No sales yet"}
          accent="bg-amber-100"
        />
        <StatCard
          icon={<CalendarDays className="h-5 w-5 text-rose-600" />}
          label="Best Sales Day"
          value={data.best_sales_day ? formatDate(data.best_sales_day) : "—"}
          sub={
            data.best_sales_day
              ? formatCurrency(data.best_sales_day_amount)
              : "No sales yet"
          }
          accent="bg-rose-100"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Sales trend */}
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm lg:col-span-3">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-crust-600" />
            <h2 className="font-semibold text-stone-800">Sales — last 7 days</h2>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weekData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#cf8248" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#cf8248" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0e6da" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} stroke="#a8a29e" />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                  stroke="#a8a29e"
                  width={60}
                  tickFormatter={(v) => `₹${v}`}
                />
                <Tooltip
                  formatter={(v: number) => [formatCurrency(v), "Sales"]}
                  contentStyle={{ borderRadius: 12, border: "1px solid #f0e6da" }}
                />
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke="#b45309"
                  strokeWidth={2.5}
                  fill="url(#salesFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top products */}
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <Trophy className="h-5 w-5 text-crust-600" />
            <h2 className="font-semibold text-stone-800">Top products</h2>
          </div>
          {topData.length === 0 ? (
            <div className="flex h-72 items-center justify-center text-sm text-stone-400">
              No sales data yet.
            </div>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topData}
                  layout="vertical"
                  margin={{ top: 0, right: 16, left: 10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0e6da" horizontal={false} />
                  <XAxis type="number" tickLine={false} axisLine={false} fontSize={12} stroke="#a8a29e" />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                    stroke="#78716c"
                    width={110}
                  />
                  <Tooltip
                    formatter={(v: number) => [`${v} units`, "Sold"]}
                    contentStyle={{ borderRadius: 12, border: "1px solid #f0e6da" }}
                    cursor={{ fill: "#faf0e6" }}
                  />
                  <Bar dataKey="quantity" radius={[0, 6, 6, 0]}>
                    {topData.map((_, i) => (
                      <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
