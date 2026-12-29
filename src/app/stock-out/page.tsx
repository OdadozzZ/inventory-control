
"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  PackageMinus,
  Search,
  ClipboardList,
  ArrowLeft,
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

type Transaction = {
  id: number;
  product_id: number;
  quantity: number;
  destination: string;
  notes: string | null;
  created_at: string;
  products: {
    name: string;
    code: string;
    unit: string;
  } | null;
};

export default function StockOutPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [selectedId, setSelectedId] = useState("");
  const [quantity, setQuantity] = useState("0");
  const [destination, setDestination] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  async function fetchData() {
    setLoading(true);

    const [productResult, transactionResult] = await Promise.all([
      supabase
        .from("products")
        .select("id, code, name, stock, unit")
        .eq("is_deleted", false)
        .order("name"),

      supabase
        .from("stock_out")
        .select(`
          id,
          product_id,
          quantity,
          destination,
          notes,
          created_at,
          products (name, code, unit)
        `)
        .order("created_at", { ascending: false }),
    ]);

    if (productResult.error) {
      alert("Gagal mengambil produk: " + productResult.error.message);
      setProducts([]);
      setTransactions([]);
    } else {
      const activeProducts = productResult.data || [];
      setProducts(activeProducts);

      const activeProductIds = new Set(
        activeProducts.map((product) => product.id)
      );

      if (transactionResult.error) {
        alert("Gagal mengambil riwayat: " + transactionResult.error.message);
        setTransactions([]);
      } else {
        const visibleTransactions = (transactionResult.data || []).filter(
          (item) => activeProductIds.has(item.product_id)
        );

        const formattedData = visibleTransactions.map((item: any) => ({
          ...item,
          products: Array.isArray(item.products)
            ? item.products[0] || null
            : item.products,
        }));

        setTransactions(formattedData as Transaction[]);
      }
    }

    setLoading(false);
  }

  useEffect(() => {
    fetchData();
  }, []);

  const selectedProduct = products.find(
    (product) => String(product.id) === selectedId
  );

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setMessage("");
    setIsError(false);

    const amount = Number(quantity);

    if (!selectedProduct) {
      setMessage("Silakan pilih barang terlebih dahulu.");
      setIsError(true);
      return;
    }

    if (!Number.isInteger(amount) || amount <= 0) {
      setMessage("Jumlah barang harus berupa angka bulat lebih dari 0.");
      setIsError(true);
      return;
    }

    if (amount > selectedProduct.stock) {
      setMessage("Stok tidak mencukupi untuk transaksi ini.");
      setIsError(true);
      return;
    }

    if (!destination.trim()) {
      setMessage("Silakan isi tujuan atau penerima barang.");
      setIsError(true);
      return;
    }

    setSaving(true);

    const { error } = await supabase.rpc("record_stock_out", {
      p_product_id: selectedProduct.id,
      p_quantity: amount,
      p_destination: destination.trim(),
      p_notes: notes.trim() || null,
    });

    setSaving(false);

    if (error) {
      setMessage("Gagal menyimpan transaksi: " + error.message);
      setIsError(true);
      return;
    }

    setMessage("Transaksi barang keluar berhasil disimpan!");
    setIsError(false);

    setSelectedId("");
    setQuantity("0");
    setDestination("");
    setNotes("");

    await fetchData();
  }

  const totalQuantity = transactions.reduce(
    (total, item) => total + item.quantity,
    0
  );

  return (
    <main className="min-h-screen w-full bg-slate-50 p-5 md:p-8">
  <div className="w-full">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600 transition"
        >
          <ArrowLeft size={16} />
          Kembali ke Dashboard
        </Link>

        <div className="mb-8 flex items-center gap-4">
          <div className="rounded-2xl bg-orange-100 p-4 text-orange-600">
            <PackageMinus size={30} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Barang Keluar
            </h1>
            <p className="text-sm text-slate-500">
              Catat pengeluaran barang dari gudang.
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
            <h2 className="mb-6 text-lg font-semibold text-slate-800">
              Form Barang Keluar
            </h2>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Pilih Barang
                </label>

                <select
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                  required
                  disabled={loading}
                >
                  <option value="">
                    {loading ? "Memuat barang..." : "-- Pilih Barang --"}
                  </option>

                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} ({product.code})
                    </option>
                  ))}
                </select>
              </div>

              {selectedProduct && (
                <div className="rounded-xl bg-blue-50 p-4">
                  <p className="text-sm text-blue-700">
                    Stok tersedia
                  </p>

                  <p className="text-2xl font-bold text-blue-800">
                    {selectedProduct.stock} {selectedProduct.unit}
                  </p>

                  <p className="mt-1 text-xs text-blue-600">
                    Kode barang: {selectedProduct.code}
                  </p>
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Jumlah Barang Keluar
                </label>

                <input
                  type="number"
                  min="1"
                  max={selectedProduct?.stock || undefined}
                  value={quantity}
                  onFocus={() => {
                    if (quantity === "0") {
                      setQuantity("");
                    }
                  }}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="Masukkan jumlah barang"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Tujuan / Penerima
                </label>

                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="Contoh: Divisi IT"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Keterangan
                </label>

                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Tambahkan keterangan jika diperlukan..."
                  rows={3}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              {message && (
                <p
                  className={`rounded-xl p-3 text-sm ${
                    isError
                      ? "bg-red-50 text-red-700"
                      : "bg-green-50 text-green-700"
                  }`}
                >
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={!selectedProduct || saving || loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <PackageMinus size={18} />
                {saving ? "Menyimpan..." : "Simpan Barang Keluar"}
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-lg font-semibold text-slate-800">
              Ringkasan
            </h2>

            <div className="mb-4 rounded-xl bg-orange-50 p-4">
              <p className="text-sm text-orange-700">
                Total Transaksi Keluar
              </p>

              <p className="mt-1 text-3xl font-bold text-orange-800">
                {transactions.length}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">
                Total Barang Dikeluarkan
              </p>

              <p className="mt-1 text-3xl font-bold text-slate-800">
                {totalQuantity}
              </p>
            </div>
          </section>
        </div>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <ClipboardList className="text-orange-600" />

            <h2 className="text-lg font-semibold text-slate-800">
              Riwayat Barang Keluar
            </h2>
          </div>

          {loading ? (
            <div className="py-10 text-center text-slate-400">
              Memuat riwayat transaksi...
            </div>
          ) : transactions.length === 0 ? (
            <div className="py-10 text-center text-slate-400">
              <Search size={32} className="mx-auto mb-3" />
              <p>Belum ada transaksi barang keluar.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b bg-slate-50 text-slate-500">
                    <th className="p-3">Barang</th>
                    <th className="p-3">Kode</th>
                    <th className="p-3">Jumlah</th>
                    <th className="p-3">Tujuan</th>
                    <th className="p-3">Tanggal</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {transactions.map((item) => (
                    <tr key={item.id} className="border-b last:border-0">
                      <td className="p-3 font-medium text-slate-800">
                        {item.products?.name || "-"}
                      </td>

                      <td className="p-3">
                        {item.products?.code || "-"}
                      </td>

                      <td className="p-3 text-orange-600 font-semibold">
                        -{item.quantity} {item.products?.unit || ""}
                      </td>

                      <td className="p-3">
                        {item.destination}
                      </td>

                      <td className="p-3">
                        {new Date(item.created_at).toLocaleString("id-ID")}
                      </td>

                      <td className="p-3">
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
                          <CheckCircle2 size={13} />
                          Berhasil
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
