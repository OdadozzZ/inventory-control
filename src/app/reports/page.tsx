
"use client";

import { useEffect, useState } from "react";
import {
  ChartNoAxesCombined,
  Package,
  PackagePlus,
  PackageMinus,
  Warehouse,
  ArrowLeft,
  RefreshCw,
  ClipboardList,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

type ReportTransaction = {
  id: number;
  productName: string;
  productCode: string;
  quantity: number;
  unit: string;
  type: "Barang Masuk" | "Barang Keluar";
  detail: string;
  created_at: string;
};

export default function ReportsPage() {
  const [totalProducts, setTotalProducts] = useState(0);
  const [totalStock, setTotalStock] = useState(0);
  const [totalIn, setTotalIn] = useState(0);
  const [totalOut, setTotalOut] = useState(0);
  const [countIn, setCountIn] = useState(0);
  const [countOut, setCountOut] = useState(0);
  const [transactions, setTransactions] = useState<ReportTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  async function fetchReports() {
    setLoading(true);
    setMessage("");

    const [productsResult, stockInResult, stockOutResult] =
      await Promise.all([
        supabase
          .from("products")
          .select("id, stock")
          .eq("is_deleted", false),

        supabase
          .from("stock_in")
          .select(`
            id,
            product_id,
            quantity,
            notes,
            created_at,
            products (name, code, unit),
            suppliers (name)
          `)
          .order("created_at", { ascending: false }),

        supabase
          .from("stock_out")
          .select(`
            id,
            product_id,
            quantity,
            notes,
            destination,
            created_at,
            products (name, code, unit)
          `)
          .order("created_at", { ascending: false }),
      ]);

    if (
      productsResult.error ||
      stockInResult.error ||
      stockOutResult.error
    ) {
      setMessage(
        "Gagal mengambil laporan: " +
          (
            productsResult.error?.message ||
            stockInResult.error?.message ||
            stockOutResult.error?.message
          )
      );
      setLoading(false);
      return;
    }

    const products = productsResult.data || [];
    const activeProductIds = new Set(products.map((p) => p.id));

    const stockIns = (stockInResult.data || []).filter((item) =>
      activeProductIds.has(item.product_id)
    );

    const stockOuts = (stockOutResult.data || []).filter((item) =>
      activeProductIds.has(item.product_id)
    );

    setTotalProducts(products.length);
    setTotalStock(
      products.reduce((total, product) => total + product.stock, 0)
    );

    setCountIn(stockIns.length);
    setCountOut(stockOuts.length);

    setTotalIn(
      stockIns.reduce((total, item) => total + item.quantity, 0)
    );

    setTotalOut(
      stockOuts.reduce((total, item) => total + item.quantity, 0)
    );

    const incoming: ReportTransaction[] = stockIns.map((item: any) => {
      const product = Array.isArray(item.products)
        ? item.products[0]
        : item.products;

      const supplier = Array.isArray(item.suppliers)
        ? item.suppliers[0]
        : item.suppliers;

      return {
        id: item.id,
        productName: product?.name || "Produk tidak ditemukan",
        productCode: product?.code || "-",
        quantity: item.quantity,
        unit: product?.unit || "",
        type: "Barang Masuk",
        detail: supplier?.name || item.notes || "-",
        created_at: item.created_at,
      };
    });

    const outgoing: ReportTransaction[] = stockOuts.map((item: any) => {
      const product = Array.isArray(item.products)
        ? item.products[0]
        : item.products;

      return {
        id: item.id,
        productName: product?.name || "Produk tidak ditemukan",
        productCode: product?.code || "-",
        quantity: item.quantity,
        unit: product?.unit || "",
        type: "Barang Keluar",
        detail: item.destination || item.notes || "-",
        created_at: item.created_at,
      };
    });

    const combined = [...incoming, ...outgoing].sort(
      (a, b) =>
        new Date(b.created_at).getTime() -
        new Date(a.created_at).getTime()
    );

    setTransactions(combined);
    setLoading(false);
  }

  useEffect(() => {
    void fetchReports();
  }, []);

  function formatDate(date: string) {
    return new Date(date).toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  function downloadCSV() {
    const header = [
      "ID",
      "Nama Barang",
      "Kode Barang",
      "Jenis Transaksi",
      "Jumlah",
      "Satuan",
      "Keterangan",
      "Tanggal",
    ];

    const rows = transactions.map((item) => [
      item.id,
      item.productName,
      item.productCode,
      item.type,
      item.quantity,
      item.unit,
      item.detail,
      formatDate(item.created_at),
    ]);

    const escapeCSV = (value: string | number) =>
      `"${String(value).replace(/"/g, '""')}"`;

    const csv = [header, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "laporan-inventory.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  return (
    <main className="min-h-screen bg-slate-50 p-5 md:p-8 text-slate-800">
      <div className="max-w-7xl mx-auto">
        <a
          href="/"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600 mb-6"
        >
          <ArrowLeft size={17} />
          Kembali ke Dashboard
        </a>

        <header className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <div className="bg-blue-100 text-blue-600 p-4 rounded-2xl">
              <ChartNoAxesCombined size={30} />
            </div>

            <div>
              <h1 className="text-2xl font-bold">Laporan Inventory</h1>
              <p className="text-sm text-slate-500 mt-1">
                Ringkasan persediaan dan aktivitas gudang.
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={fetchReports}
              disabled={loading}
              className="flex items-center gap-2 border border-slate-300 bg-white px-4 py-3 rounded-xl text-sm font-medium hover:bg-slate-50"
            >
              <RefreshCw size={16} />
              Refresh
            </button>

            <button
              onClick={downloadCSV}
              disabled={loading || transactions.length === 0}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-3 rounded-xl text-sm font-semibold hover:bg-blue-700 disabled:bg-slate-300"
            >
              Unduh CSV
            </button>
          </div>
        </header>

        {message && (
          <div className="bg-red-50 text-red-700 rounded-xl p-4 mb-6 text-sm">
            {message}
          </div>
        )}

        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-7">
          {[
            {
              title: "Total Produk",
              value: totalProducts,
              icon: Package,
              color: "text-blue-600",
              bg: "bg-blue-50",
              description: "Jenis produk terdaftar",
            },
            {
              title: "Total Stok",
              value: totalStock,
              icon: Warehouse,
              color: "text-violet-600",
              bg: "bg-violet-50",
              description: "Seluruh stok saat ini",
            },
            {
              title: "Barang Masuk",
              value: totalIn,
              icon: PackagePlus,
              color: "text-emerald-600",
              bg: "bg-emerald-50",
              description: `${countIn} transaksi masuk`,
            },
            {
              title: "Barang Keluar",
              value: totalOut,
              icon: PackageMinus,
              color: "text-orange-600",
              bg: "bg-orange-50",
              description: `${countOut} transaksi keluar`,
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"
              >
                <div className="flex justify-between items-center">
                  <p className="text-sm text-slate-500">{item.title}</p>
                  <div className={`${item.bg} ${item.color} p-3 rounded-xl`}>
                    <Icon size={21} />
                  </div>
                </div>

                <h2 className="text-3xl font-bold mt-4">
                  {loading ? "..." : item.value.toLocaleString("id-ID")}
                </h2>

                <p className="text-xs text-slate-400 mt-2">
                  {item.description}
                </p>
              </div>
            );
          })}
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-7">
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex items-center gap-3">
              <div className="bg-emerald-100 text-emerald-600 p-3 rounded-xl">
                <TrendingUp size={22} />
              </div>
              <div>
                <p className="text-sm text-slate-500">
                  Total Transaksi Masuk
                </p>
                <h3 className="text-2xl font-bold">
                  {loading ? "..." : countIn}
                </h3>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex items-center gap-3">
              <div className="bg-orange-100 text-orange-600 p-3 rounded-xl">
                <TrendingDown size={22} />
              </div>
              <div>
                <p className="text-sm text-slate-500">
                  Total Transaksi Keluar
                </p>
                <h3 className="text-2xl font-bold">
                  {loading ? "..." : countOut}
                </h3>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <ClipboardList className="text-blue-600" />
            <div>
              <h2 className="text-lg font-bold">Riwayat Transaksi</h2>
              <p className="text-xs text-slate-400 mt-1">
                Aktivitas transaksi dari barang yang masih aktif.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="bg-slate-50 text-slate-500 border-b">
                  <th className="p-3">ID</th>
                  <th className="p-3">Barang</th>
                  <th className="p-3">Jenis</th>
                  <th className="p-3">Jumlah</th>
                  <th className="p-3">Keterangan</th>
                  <th className="p-3">Tanggal</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="text-center p-8 text-slate-400">
                      Memuat laporan...
                    </td>
                  </tr>
                ) : transactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center p-8 text-slate-400">
                      Belum ada transaksi.
                    </td>
                  </tr>
                ) : (
                  transactions.map((item, index) => (
                    <tr
                      key={`${item.type}-${item.id}-${index}`}
                      className="border-b last:border-0"
                    >
                      <td className="p-3 font-medium">
                        {item.type === "Barang Masuk" ? "IN" : "OUT"}-{item.id}
                      </td>

                      <td className="p-3">
                        <p className="font-semibold">{item.productName}</p>
                        <p className="text-xs text-slate-400">
                          {item.productCode}
                        </p>
                      </td>

                      <td className="p-3">
                        <span
                          className={
                            item.type === "Barang Masuk"
                              ? "text-emerald-600 font-medium"
                              : "text-orange-600 font-medium"
                          }
                        >
                          {item.type}
                        </span>
                      </td>

                      <td className="p-3 font-semibold">
                        {item.type === "Barang Masuk" ? "+" : "-"}
                        {item.quantity} {item.unit}
                      </td>

                      <td className="p-3 text-slate-500">{item.detail}</td>

                      <td className="p-3 whitespace-nowrap text-slate-500">
                        {formatDate(item.created_at)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <p className="text-xs text-slate-400 text-center mt-6">
          Laporan berdasarkan data transaksi barang yang masih aktif.
        </p>
      </div>
    </main>
  );
}
