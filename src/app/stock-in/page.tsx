
"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  PackagePlus,
  Search,
  CheckCircle,
  ClipboardList,
  ArrowLeft,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

type Product = {
  id: number;
  code: string;
  name: string;
  stock: number;
  unit: string;
};

type Supplier = {
  id: number;
  name: string;
};

type Transaction = {
  id: number;
  product_id: number;
  quantity: number;
  notes: string | null;
  created_at: string;
  products: {
    name: string;
    code: string;
    unit: string;
  } | null;
  suppliers: {
    name: string;
  } | null;
};

export default function StockInPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [selected, setSelected] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [supplier, setSupplier] = useState("");
  const [notes, setNotes] = useState("");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function fetchData() {
    setLoading(true);

    const [productResult, supplierResult, transactionResult] =
      await Promise.all([
        supabase
          .from("products")
          .select("id, code, name, stock, unit")
          .eq("is_deleted", false)
          .order("name"),

        supabase
          .from("suppliers")
          .select("id, name")
          .order("name"),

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
          suppliers: Array.isArray(item.suppliers)
            ? item.suppliers[0] || null
            : item.suppliers,
        }));

        setTransactions(formattedData as Transaction[]);
      }
    }

    if (supplierResult.error) {
      alert("Gagal mengambil supplier: " + supplierResult.error.message);
    } else {
      setSuppliers(supplierResult.data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    fetchData();
  }, []);

  const product = products.find(
    (p) => String(p.id) === selected
  );

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.code.toLowerCase().includes(search.toLowerCase())
  );

  async function submitTransaction(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const amount = Number(quantity);

    if (!product || !Number.isInteger(amount) || amount <= 0) {
      alert("Pilih barang dan masukkan jumlah minimal 1.");
      return;
    }

    setSaving(true);

    const { error } = await supabase.rpc("record_stock_in", {
      p_product_id: product.id,
      p_quantity: amount,
      p_supplier_id: supplier ? Number(supplier) : null,
      p_notes: notes.trim() || null,
    });

    setSaving(false);

    if (error) {
      alert("Gagal menyimpan transaksi: " + error.message);
      return;
    }

    alert("Barang masuk berhasil disimpan dan stok telah diperbarui!");

    setSelected("");
    setQuantity("1");
    setSupplier("");
    setNotes("");
    setSearch("");

    await fetchData();
  }

  return (
    <main className="min-h-screen bg-slate-50 p-5 md:p-8 text-slate-800">
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600 transition"
        >
          <ArrowLeft size={16} />
          Kembali ke Dashboard
        </Link>
      </div>

      <header className="mb-8">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-100 text-emerald-600 p-3 rounded-xl">
            <PackagePlus size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold">Barang Masuk</h1>
            <p className="text-sm text-slate-500 mt-1">
              Catat penerimaan barang ke dalam gudang.
            </p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="font-bold text-lg mb-6">
            Form Penerimaan Barang
          </h2>

          <form onSubmit={submitTransaction} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold mb-2">
                Cari Barang
              </label>

              <div className="relative">
                <Search
                  className="absolute left-3 top-3 text-slate-400"
                  size={19}
                />

                <input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setSelected("");
                  }}
                  placeholder="Cari nama barang atau kode..."
                  className="w-full border rounded-xl py-3 pl-10 pr-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="mt-2 border rounded-xl overflow-hidden">
                {loading ? (
                  <p className="p-4 text-sm text-slate-400">
                    Memuat barang...
                  </p>
                ) : (
                  filtered.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => {
                        setSelected(String(p.id));
                        setSearch(p.name);
                      }}
                      className={`w-full text-left p-3 border-b last:border-0 hover:bg-blue-50 ${
                        selected === String(p.id) ? "bg-blue-50" : ""
                      }`}
                    >
                      <div className="flex justify-between">
                        <span className="font-medium text-sm">
                          {p.name}
                        </span>
                        <span className="text-xs text-slate-400">
                          {p.code}
                        </span>
                      </div>

                      <p className="text-xs text-slate-500 mt-1">
                        Stok saat ini: {p.stock} {p.unit}
                      </p>
                    </button>
                  ))
                )}

                {!loading && filtered.length === 0 && (
                  <p className="p-4 text-sm text-slate-400">
                    Barang tidak ditemukan.
                  </p>
                )}
              </div>
            </div>

            {product && (
              <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4">
                <p className="text-xs text-emerald-700">
                  Barang dipilih
                </p>
                <p className="font-bold mt-1">{product.name}</p>
                <p className="text-sm text-slate-500">
                  {product.code} · Stok: {product.stock} {product.unit}
                </p>
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold mb-2">
                Jumlah Barang Masuk
              </label>

              <input
                type="number"
                min="1"
                step="1"
                required
                value={quantity}
                onFocus={(e) => {
                  if (e.currentTarget.value === "0") {
                    setQuantity("");
                  }
                }}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full border rounded-xl p-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Supplier / Pemasok
              </label>

              <select
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                className="w-full border rounded-xl p-3 outline-none focus:border-blue-500"
              >
                <option value="">Pilih supplier (opsional)</option>

                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Catatan
              </label>

              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Keterangan penerimaan barang..."
                rows={3}
                className="w-full border rounded-xl p-3 outline-none focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={!product || saving || loading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white rounded-xl p-3 font-semibold flex justify-center items-center gap-2"
            >
              <CheckCircle size={19} />
              {saving ? "Menyimpan..." : "Simpan Barang Masuk"}
            </button>
          </form>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 h-fit">
          <h2 className="font-bold text-lg mb-5">
            Ringkasan Transaksi
          </h2>

          <div className="bg-emerald-50 rounded-xl p-4 mb-4">
            <PackagePlus className="text-emerald-600 mb-3" size={25} />
            <p className="text-sm text-slate-500">
              Total transaksi tersimpan
            </p>
            <h3 className="text-3xl font-bold">
              {transactions.length}
            </h3>
          </div>

          <div className="border-t pt-4 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Jenis transaksi</span>
              <span className="font-semibold text-emerald-600">
                Barang Masuk
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Tanggal</span>
              <span className="font-medium">
                {new Date().toLocaleDateString("id-ID")}
              </span>
            </div>
          </div>
        </section>
      </div>

      <section className="bg-white border border-slate-200 rounded-2xl p-6 mt-6">
        <div className="flex items-center gap-2 mb-5">
          <ClipboardList size={21} />
          <h2 className="font-bold text-lg">
            Riwayat Barang Masuk
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-3">Barang</th>
                <th className="p-3">Kode</th>
                <th className="p-3">Jumlah</th>
                <th className="p-3">Supplier</th>
                <th className="p-3">Tanggal</th>
              </tr>
            </thead>

            <tbody>
              {transactions.map((t) => (
                <tr key={t.id} className="border-t">
                  <td className="p-3 font-medium">
                    {t.products?.name || "-"}
                  </td>

                  <td className="p-3">
                    {t.products?.code || "-"}
                  </td>

                  <td className="p-3 text-emerald-600 font-semibold">
                    +{t.quantity} {t.products?.unit || ""}
                  </td>

                  <td className="p-3">
                    {t.suppliers?.name || "-"}
                  </td>

                  <td className="p-3 text-slate-500">
                    {new Date(t.created_at).toLocaleString("id-ID")}
                  </td>
                </tr>
              ))}

              {!loading && transactions.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="text-center p-8 text-slate-400"
                  >
                    Belum ada transaksi barang masuk.
                  </td>
                </tr>
              )}

              {loading && (
                <tr>
                  <td
                    colSpan={5}
                    className="text-center p-8 text-slate-400"
                  >
                    Memuat riwayat transaksi...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
