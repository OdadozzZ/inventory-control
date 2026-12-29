
"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Warehouse,
  Search,
  ClipboardList,
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

type Product = {
  id: number;
  code: string;
  name: string;
  stock: number;
  unit: string;
};

type Opname = {
  id: number;
  product_id: number;
  system_stock: number;
  physical_stock: number;
  difference: number;
  notes: string | null;
  created_at: string;
  productName: string;
  productCode: string;
  unit: string;
};

export default function StockOpnamePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [history, setHistory] = useState<Opname[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [physicalStock, setPhysicalStock] = useState("");
  const [notes, setNotes] = useState("");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const selectedProduct = products.find(
    (product) => String(product.id) === selectedId
  );

  const difference =
    physicalStock !== "" && selectedProduct
      ? Number(physicalStock) - selectedProduct.stock
      : 0;

  async function fetchData() {
    setLoading(true);

    const [productResult, historyResult] = await Promise.all([
      supabase
        .from("products")
        .select("id, code, name, stock, unit")
        .eq("is_deleted", false)
        .order("name"),

      supabase
        .from("stock_opname")
        .select(`
          id,
          product_id,
          system_stock,
          physical_stock,
          difference,
          notes,
          created_at,
          products (name, code, unit)
        `)
        .order("created_at", { ascending: false }),
    ]);

    if (productResult.error) {
      setMessage("Gagal mengambil produk: " + productResult.error.message);
      setProducts([]);
      setHistory([]);
      setLoading(false);
      return;
    }

    if (historyResult.error) {
      setMessage("Gagal mengambil riwayat: " + historyResult.error.message);
      setProducts(productResult.data || []);
      setHistory([]);
      setLoading(false);
      return;
    }

    const activeProducts = productResult.data || [];
    setProducts(activeProducts);

    // Ambil hanya riwayat dari produk yang belum dihapus.
    const activeProductIds = new Set(
      activeProducts.map((product) => product.id)
    );

    const visibleHistory = (historyResult.data || []).filter(
      (item) => activeProductIds.has(item.product_id)
    );

    const formattedHistory: Opname[] = visibleHistory.map(
      (item: any) => {
        const product = Array.isArray(item.products)
          ? item.products[0]
          : item.products;

        return {
          id: item.id,
          product_id: item.product_id,
          system_stock: item.system_stock,
          physical_stock: item.physical_stock,
          difference: item.difference,
          notes: item.notes,
          created_at: item.created_at,
          productName: product?.name || "-",
          productCode: product?.code || "-",
          unit: product?.unit || "",
        };
      }
    );

    setHistory(formattedHistory);
    setMessage("");
    setLoading(false);
  }

  useEffect(() => {
    fetchData();
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (!selectedProduct) {
      setMessage("Silakan pilih barang terlebih dahulu.");
      return;
    }

    const amount = Number(physicalStock);

    if (
      physicalStock === "" ||
      !Number.isInteger(amount) ||
      amount < 0
    ) {
      setMessage("Stok fisik harus berupa angka bulat minimal 0.");
      return;
    }

    const confirmed = window.confirm(
      `Stok ${selectedProduct.name} akan diubah dari ${selectedProduct.stock} menjadi ${amount}. Lanjutkan?`
    );

    if (!confirmed) return;

    setSaving(true);

    const { error } = await supabase.rpc("record_stock_opname", {
      p_product_id: selectedProduct.id,
      p_physical_stock: amount,
      p_notes: notes.trim() || null,
    });

    if (error) {
      setMessage("Gagal menyimpan Stock Opname: " + error.message);
      setSaving(false);
      return;
    }

    setSelectedId("");
    setPhysicalStock("");
    setNotes("");
    setMessage(
      "Stock Opname berhasil disimpan dan stok produk telah diperbarui."
    );

    await fetchData();
    setSaving(false);
  }

  const filteredHistory = history.filter((item) => {
    const keyword = search.toLowerCase();

    return (
      item.productName.toLowerCase().includes(keyword) ||
      item.productCode.toLowerCase().includes(keyword)
    );
  });

  const totalOpname = history.length;

  const adjustedItems = history.filter(
    (item) => item.difference !== 0
  ).length;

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

        <header className="flex items-center gap-4 mb-8">
          <div className="bg-blue-100 text-blue-600 p-4 rounded-2xl">
            <Warehouse size={30} />
          </div>

          <div>
            <h1 className="text-2xl font-bold">Stock Opname</h1>
            <p className="text-sm text-slate-500 mt-1">
              Sesuaikan stok sistem dengan jumlah fisik di gudang.
            </p>
          </div>
        </header>

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-7">
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <p className="text-sm text-slate-500">
              Total Pemeriksaan
            </p>
            <h2 className="text-3xl font-bold mt-3">
              {loading ? "..." : totalOpname}
            </h2>
            <p className="text-xs text-slate-400 mt-2">
              Seluruh riwayat Stock Opname produk aktif
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <p className="text-sm text-slate-500">
              Pemeriksaan dengan Selisih
            </p>
            <h2 className="text-3xl font-bold mt-3">
              {loading ? "..." : adjustedItems}
            </h2>
            <p className="text-xs text-orange-600 mt-2">
              Jumlah pemeriksaan yang memerlukan penyesuaian
            </p>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 mb-7">
          <h2 className="text-lg font-bold mb-6">
            Form Pemeriksaan Stok
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium mb-2">
                Pilih Barang
              </label>

              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full border border-slate-300 rounded-xl p-3 text-sm bg-white"
                required
                disabled={loading}
              >
                <option value="">-- Pilih Barang --</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} ({product.code})
                  </option>
                ))}
              </select>
            </div>

            {selectedProduct && (
              <div className="bg-blue-50 rounded-xl p-4">
                <p className="text-sm text-blue-700">
                  Stok saat ini di sistem
                </p>
                <p className="text-2xl font-bold text-blue-800 mt-1">
                  {selectedProduct.stock} {selectedProduct.unit}
                </p>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-2">
                Jumlah Stok Fisik
              </label>

              <input
                type="number"
                min="0"
                step="1"
                value={physicalStock}
                onChange={(e) => setPhysicalStock(e.target.value)}
                placeholder="Masukkan hasil perhitungan fisik"
                className="w-full border border-slate-300 rounded-xl p-3 text-sm"
                required
              />
            </div>

            {selectedProduct &&
              physicalStock !== "" &&
              Number.isInteger(Number(physicalStock)) &&
              Number(physicalStock) >= 0 && (
                <div className="rounded-xl p-4 bg-slate-50">
                  <p className="text-sm text-slate-500">
                    Selisih stok
                  </p>

                  <p
                    className={`text-2xl font-bold mt-1 ${
                      difference > 0
                        ? "text-emerald-600"
                        : difference < 0
                        ? "text-red-600"
                        : "text-blue-600"
                    }`}
                  >
                    {difference > 0 ? "+" : ""}
                    {difference} {selectedProduct.unit}
                  </p>

                  <p className="text-xs text-slate-500 mt-2">
                    {difference > 0
                      ? "Stok fisik lebih banyak daripada stok sistem."
                      : difference < 0
                      ? "Stok fisik lebih sedikit daripada stok sistem."
                      : "Stok fisik sesuai dengan stok sistem."}
                  </p>
                </div>
              )}

            <div>
              <label className="block text-sm font-medium mb-2">
                Keterangan
              </label>

              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Contoh: Pemeriksaan stok akhir bulan..."
                className="w-full border border-slate-300 rounded-xl p-3 text-sm"
              />
            </div>

            {message && (
              <p className="rounded-xl bg-slate-100 p-3 text-sm">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={saving || loading}
              className="w-full flex justify-center items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl p-3 font-semibold"
            >
              <CheckCircle2 size={18} />
              {saving ? "Menyimpan..." : "Simpan Stock Opname"}
            </button>
          </form>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
            <div className="flex items-center gap-3">
              <ClipboardList className="text-blue-600" />
              <h2 className="text-lg font-bold">
                Riwayat Stock Opname
              </h2>
            </div>

            <button
              onClick={fetchData}
              className="flex items-center gap-2 text-sm text-blue-600 font-medium"
            >
              <RefreshCw size={15} />
              Refresh
            </button>
          </div>

          <div className="relative mb-5 max-w-md">
            <Search
              size={18}
              className="absolute left-3 top-3.5 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau kode barang..."
              className="w-full border border-slate-300 rounded-xl py-3 pl-10 pr-3 text-sm"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="bg-slate-50 text-slate-500 border-b">
                  <th className="p-3">Barang</th>
                  <th className="p-3">Stok Sistem</th>
                  <th className="p-3">Stok Fisik</th>
                  <th className="p-3">Selisih</th>
                  <th className="p-3">Keterangan</th>
                  <th className="p-3">Tanggal</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="text-center p-8 text-slate-400">
                      Memuat data...
                    </td>
                  </tr>
                ) : filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center p-8 text-slate-400">
                      Belum ada riwayat Stock Opname.
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((item) => (
                    <tr key={item.id} className="border-b last:border-0">
                      <td className="p-3">
                        <p className="font-medium">{item.productName}</p>
                        <p className="text-xs text-slate-400">
                          {item.productCode}
                        </p>
                      </td>

                      <td className="p-3">
                        {item.system_stock} {item.unit}
                      </td>

                      <td className="p-3 font-semibold">
                        {item.physical_stock} {item.unit}
                      </td>

                      <td className="p-3">
                        <span
                          className={`font-semibold ${
                            item.difference > 0
                              ? "text-emerald-600"
                              : item.difference < 0
                              ? "text-red-600"
                              : "text-blue-600"
                          }`}
                        >
                          {item.difference > 0 ? "+" : ""}
                          {item.difference} {item.unit}
                        </span>
                      </td>

                      <td className="p-3">
                        {item.notes || "-"}
                      </td>

                      <td className="p-3 whitespace-nowrap text-slate-500">
                        {new Date(item.created_at).toLocaleString("id-ID")}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
