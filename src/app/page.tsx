
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Package,
  PackagePlus,
  PackageMinus,
  Warehouse,
  ClipboardList,
  ChartNoAxesCombined,
  Users,
  Search,
  Bell,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  ScanLine,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { supabase } from "../lib/supabase";

type Product = {
  id: number;
  code: string;
  name: string;
  stock: number;
  min_stock: number;
  unit: string;
};

type Transaction = {
  id: number;
  name: string;
  type: string;
  qty: number;
  unit: string;
  date: string;
};

const menu = [
  { name: "Dashboard", icon: LayoutDashboard, href: "/" },
  { name: "Data Barang", icon: Package, href: "/products" },
  { name: "Barang Masuk", icon: PackagePlus, href: "/stock-in" },
  { name: "Barang Keluar", icon: PackageMinus, href: "/stock-out" },
  { name: "Kategori", icon: ClipboardList, href: "/categories" },
  { name: "Supplier", icon: Users, href: "/suppliers" },
  { name: "Stock Opname", icon: Warehouse, href: "/stock-opname" },
  { name: "Laporan", icon: ChartNoAxesCombined, href: "/reports" },
];

export default function Dashboard() {
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [chartData, setChartData] = useState<
    { day: string; masuk: number; keluar: number }[]
  >([]);
  const [totalIn, setTotalIn] = useState(0);
  const [totalOut, setTotalOut] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  async function fetchDashboard() {
    setLoading(true);

    const [productResult, stockInResult, stockOutResult] =
      await Promise.all([
        supabase
          .from("products")
          .select("id, code, name, stock, min_stock, unit"),

        supabase
          .from("stock_in")
          .select("id, quantity, created_at, products(name, unit)")
          .order("created_at", { ascending: false }),

        supabase
          .from("stock_out")
          .select("id, quantity, created_at, products(name, unit)")
          .order("created_at", { ascending: false }),
      ]);

    if (
      productResult.error ||
      stockInResult.error ||
      stockOutResult.error
    ) {
      console.error(
        productResult.error ||
        stockInResult.error ||
        stockOutResult.error
      );
      setLoading(false);
      return;
    }

    const productData = (productResult.data || []) as Product[];
    const stockIns = stockInResult.data || [];
    const stockOuts = stockOutResult.data || [];

    setProducts(productData);

    setTotalIn(
      stockIns.reduce((sum, item) => sum + item.quantity, 0)
    );

    setTotalOut(
      stockOuts.reduce((sum, item) => sum + item.quantity, 0)
    );

    const incoming: Transaction[] = stockIns.map((item: any) => {
      const product = Array.isArray(item.products)
        ? item.products[0]
        : item.products;

      return {
        id: item.id,
        name: product?.name || "Produk tidak ditemukan",
        type: "Barang Masuk",
        qty: item.quantity,
        unit: product?.unit || "",
        date: item.created_at,
      };
    });

    const outgoing: Transaction[] = stockOuts.map((item: any) => {
      const product = Array.isArray(item.products)
        ? item.products[0]
        : item.products;

      return {
        id: item.id,
        name: product?.name || "Produk tidak ditemukan",
        type: "Barang Keluar",
        qty: item.quantity,
        unit: product?.unit || "",
        date: item.created_at,
      };
    });

    const combined = [...incoming, ...outgoing].sort(
      (a, b) =>
        new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    setTransactions(combined.slice(0, 8));

    const days = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - i);

      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);

      const masuk = stockIns
        .filter((item) => {
          const time = new Date(item.created_at).getTime();
          return time >= date.getTime() && time < nextDate.getTime();
        })
        .reduce((sum, item) => sum + item.quantity, 0);

      const keluar = stockOuts
        .filter((item) => {
          const time = new Date(item.created_at).getTime();
          return time >= date.getTime() && time < nextDate.getTime();
        })
        .reduce((sum, item) => sum + item.quantity, 0);

      days.push({
        day: date.toLocaleDateString("id-ID", {
          weekday: "short",
        }),
        masuk,
        keluar,
      });
    }

    setChartData(days);
    setLoading(false);
  }

  useEffect(() => {
    fetchDashboard();
  }, []);

  const totalStock = products.reduce(
    (sum, product) => sum + product.stock,
    0
  );

  const lowStock = products.filter(
    (product) => product.stock <= product.min_stock
  );

  const filteredTransactions = transactions.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase())
  );

  const stats = [
    {
      title: "Total Produk",
      value: products.length,
      icon: Package,
    },
    {
      title: "Total Stok",
      value: totalStock,
      icon: Warehouse,
    },
    {
      title: "Barang Masuk",
      value: totalIn,
      icon: PackagePlus,
    },
    {
      title: "Barang Keluar",
      value: totalOut,
      icon: PackageMinus,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex">

      {/* SIDEBAR */}
      <aside className="hidden md:flex w-64 bg-white border-r border-slate-200 flex-col fixed h-screen">
        <div className="px-6 py-7 flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-xl text-white">
            <Warehouse size={25} />
          </div>
          <div>
            <h1 className="font-bold text-lg">StockMaster</h1>
            <p className="text-xs text-slate-400">
              Inventory System
            </p>
          </div>
        </div>

        <div className="px-5 mt-3">
          <p className="text-xs font-semibold text-slate-400 mb-3">
            MENU UTAMA
          </p>

          <nav className="space-y-1">
            {menu.map((item, index) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                    index === 0
                      ? "bg-blue-600 text-white shadow-md shadow-blue-200"
                      : "text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  <Icon size={19} />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto p-5">
          <div className="bg-blue-50 rounded-xl p-4">
            <p className="font-semibold text-sm text-blue-800">
              Inventory Control
            </p>
            <p className="text-xs text-blue-600 mt-1">
              Sistem pengelolaan persediaan gudang.
            </p>
          </div>
          <p className="text-xs text-slate-400 mt-5 text-center">
            © 2026 Inventory System
          </p>
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex-1 md:ml-64 p-5 md:p-8">

        <header className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold">Dashboard</h2>
            <p className="text-sm text-slate-500 mt-1">
              Selamat datang di Inventory Control System
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchDashboard}
              className="p-3 bg-white rounded-xl border border-slate-200"
              title="Refresh data"
            >
              <Bell size={20} />
            </button>

            <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-xl px-3 py-2">
              <div className="w-9 h-9 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-bold">
                A
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-semibold">Administrator</p>
                <p className="text-xs text-slate-400">Admin Gudang</p>
              </div>
            </div>
          </div>
        </header>

        {/* SEARCH */}
        <div className="relative mb-7 max-w-md">
          <Search
            className="absolute left-4 top-3.5 text-slate-400"
            size={19}
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            type="text"
            placeholder="Cari barang di transaksi terbaru..."
            className="w-full bg-white border border-slate-200 rounded-xl py-3 pl-12 pr-4 text-sm outline-none focus:border-blue-500"
          />
        </div>

        {/* STATISTICS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-7">
          {stats.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-500">
                    {item.title}
                  </p>
                  <div className="bg-slate-100 p-2.5 rounded-xl">
                    <Icon size={21} className="text-blue-600" />
                  </div>
                </div>

                <h3 className="text-3xl font-bold mt-4">
                  {loading ? "..." : item.value.toLocaleString("id-ID")}
                </h3>
                <p className="text-xs text-slate-400 mt-2">
                  Data langsung dari database
                </p>
              </div>
            );
          })}
        </div>

        {/* CHART AND LOW STOCK */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 mb-7">

          <section className="xl:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="mb-6">
              <h3 className="font-bold text-lg">
                Pergerakan Stok
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Aktivitas barang masuk dan keluar selama 7 hari terakhir
              </p>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="day" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar
                    dataKey="masuk"
                    name="Barang Masuk"
                    fill="#2563eb"
                    radius={[5, 5, 0, 0]}
                  />
                  <Bar
                    dataKey="keluar"
                    name="Barang Keluar"
                    fill="#f59e0b"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex justify-between items-center mb-5">
              <h3 className="font-bold">Stok Menipis</h3>
              <AlertTriangle className="text-orange-500" size={20} />
            </div>

            <div className="space-y-5">
              {loading ? (
                <p className="text-sm text-slate-400">
                  Memuat data...
                </p>
              ) : lowStock.length === 0 ? (
                <p className="text-sm text-slate-400">
                  Tidak ada stok menipis.
                </p>
              ) : (
                lowStock.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="border-b border-slate-100 pb-4 last:border-0"
                  >
                    <div className="flex justify-between gap-2">
                      <div>
                        <p className="font-medium text-sm">
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          {item.code}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-red-600">
                        {item.stock} {item.unit}
                      </span>
                    </div>

                    <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3">
                      <div
                        className="bg-red-500 h-1.5 rounded-full"
                        style={{
                          width: `${
                            item.min_stock > 0
                              ? Math.min(
                                  100,
                                  (item.stock / item.min_stock) * 100
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>

            <Link
              href="/products"
              className="block w-full mt-3 text-sm text-blue-600 font-semibold"
            >
              Lihat semua barang →
            </Link>
          </section>
        </div>

        {/* TRANSACTIONS */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex justify-between items-center mb-5">
            <div>
              <h3 className="font-bold text-lg">
                Transaksi Terbaru
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Riwayat aktivitas gudang
              </p>
            </div>

            <Link
              href="/reports"
              className="text-blue-600 text-sm font-semibold"
            >
              Lihat semua
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="text-slate-400 border-b border-slate-100">
                  <th className="py-3 pr-4">ID Transaksi</th>
                  <th className="py-3 pr-4">Nama Barang</th>
                  <th className="py-3 pr-4">Jenis</th>
                  <th className="py-3 pr-4">Jumlah</th>
                  <th className="py-3 pr-4">Tanggal</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Memuat transaksi...
                    </td>
                  </tr>
                ) : filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Tidak ada transaksi ditemukan.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((item, index) => (
                    <tr
                      key={`${item.type}-${item.id}-${index}`}
                      className="border-b border-slate-50"
                    >
                      <td className="py-4 pr-4 font-medium">
                        {item.type === "Barang Masuk" ? "IN" : "OUT"}-{item.id}
                      </td>
                      <td className="py-4 pr-4">{item.name}</td>
                      <td className="py-4 pr-4">
                        <span
                          className={
                            item.type === "Barang Masuk"
                              ? "text-emerald-600"
                              : "text-orange-600"
                          }
                        >
                          {item.type}
                        </span>
                      </td>
                      <td className="py-4 pr-4 font-semibold">
                        {item.type === "Barang Masuk" ? "+" : "-"}
                        {item.qty} {item.unit}
                      </td>
                      <td className="py-4 pr-4 text-slate-500 whitespace-nowrap">
                        {new Date(item.date).toLocaleString("id-ID")}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* QUICK SCAN */}
        <div className="mt-7 bg-blue-600 text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold">Inventory Scanner</h3>
            <p className="text-sm text-blue-100 mt-1">
              Scan barcode untuk memproses barang gudang.
            </p>
          </div>

          <Link
            href="/products"
            className="bg-white text-blue-700 px-5 py-3 rounded-xl font-semibold flex items-center gap-2"
          >
            <ScanLine size={19} />
            Lihat Barang
          </Link>
        </div>
      </main>
    </div>
  );
}
