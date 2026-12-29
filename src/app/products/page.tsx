
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import {
  Package,
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  Filter,
  AlertTriangle,
  Barcode,
  Boxes,
  ArrowLeft,
} from "lucide-react";

type Product = {
  id: number;
  sku: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  minStock: number;
  price: number;
};

type ProductForm = {
  sku: string;
  name: string;
  category: string;
  quantity: string;
  unit: string;
  minStock: string;
  price: string;
};

const emptyProduct: ProductForm = {
  sku: "",
  name: "",
  category: "ATK",
  quantity: "0",
  unit: "Pcs",
  minStock: "5",
  price: "0",
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Semua");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyProduct);

  const loadProducts = useCallback(async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("is_deleted", false)
      .order("id", { ascending: false });

    if (error) {
      alert("Gagal mengambil data produk: " + error.message);
      setLoading(false);
      return;
    }

    const formattedProducts: Product[] = (data || []).map((item: any) => ({
      id: item.id,
      sku: item.code,
      name: item.name,
      category: item.category || "Lainnya",
      quantity: item.stock,
      unit: item.unit,
      minStock: item.min_stock,
      price: Number(item.price),
    }));

    setProducts(formattedProducts);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(search.toLowerCase()) ||
      product.sku.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      category === "Semua" || product.category === category;

    return matchesSearch && matchesCategory;
  });

  const lowStock = products.filter(
    (product) => product.quantity <= product.minStock
  ).length;

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...emptyProduct,
      sku: `BRG${String(Date.now()).slice(-5)}`,
    });
    setShowModal(true);
  };

  const openEditModal = (product: Product) => {
    setEditingId(product.id);

    setForm({
      sku: product.sku,
      name: product.name,
      category: product.category,
      quantity: String(product.quantity),
      unit: product.unit,
      minStock: String(product.minStock),
      price: String(product.price),
    });

    setShowModal(true);
  };

  const saveProduct = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (saving) return;

    if (!form.name.trim() || !form.sku.trim()) {
      alert("Nama dan SKU barang wajib diisi.");
      return;
    }

    if (
      form.quantity === "" ||
      form.minStock === "" ||
      form.price === ""
    ) {
      alert("Semua kolom angka wajib diisi.");
      return;
    }

    if (
      products.some(
        (p) =>
          p.sku.toLowerCase() === form.sku.trim().toLowerCase() &&
          p.id !== editingId
      )
    ) {
      alert("SKU sudah digunakan. Gunakan SKU yang berbeda.");
      return;
    }

    const productData = {
      code: form.sku.trim(),
      name: form.name.trim(),
      category: form.category,
      stock: Number(form.quantity),
      unit: form.unit,
      min_stock: Number(form.minStock),
      price: Number(form.price),
    };

    setSaving(true);

    let error;

    if (editingId !== null) {
      const result = await supabase
        .from("products")
        .update(productData)
        .eq("id", editingId);

      error = result.error;
    } else {
      const result = await supabase
        .from("products")
        .insert({
          ...productData,
          is_deleted: false,
        });

      error = result.error;
    }

    setSaving(false);

    if (error) {
      alert("Gagal menyimpan produk: " + error.message);
      return;
    }

    alert(
      editingId !== null
        ? "Produk berhasil diperbarui!"
        : "Produk berhasil ditambahkan!"
    );

    setShowModal(false);
    setEditingId(null);
    setForm(emptyProduct);

    await loadProducts();
  };

  const deleteProduct = async (id: number) => {
    const confirmed = window.confirm(
      "Apakah kamu yakin ingin menghapus barang ini? Barang akan hilang dari daftar produk, tetapi riwayat transaksi tetap tersimpan."
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("products")
      .update({ is_deleted: true })
      .eq("id", id);

    if (error) {
      alert("Gagal menghapus produk: " + error.message);
      return;
    }

    alert("Produk berhasil dihapus dari daftar!");

    await loadProducts();
  };

  const rupiah = (value: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(value);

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

      <header className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold">Data Barang</h1>
          <p className="text-sm text-slate-500 mt-1">
            Kelola seluruh persediaan barang gudang.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-5 py-3 flex items-center gap-2 text-sm font-semibold"
        >
          <Plus size={19} />
          Tambah Barang
        </button>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-7">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex justify-between">
            <p className="text-sm text-slate-500">Total Produk</p>
            <Package className="text-blue-600" />
          </div>
          <h2 className="text-3xl font-bold mt-3">
            {products.length}
          </h2>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex justify-between">
            <p className="text-sm text-slate-500">Total Unit Stok</p>
            <Boxes className="text-emerald-600" />
          </div>
          <h2 className="text-3xl font-bold mt-3">
            {products.reduce((sum, p) => sum + p.quantity, 0)}
          </h2>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex justify-between">
            <p className="text-sm text-slate-500">Stok Menipis</p>
            <AlertTriangle className="text-orange-500" />
          </div>
          <h2 className="text-3xl font-bold mt-3">
            {lowStock}
          </h2>
        </div>
      </div>

      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm">
        <div className="p-5 flex flex-wrap gap-3 justify-between items-center">
          <div>
            <h2 className="font-bold text-lg">Daftar Produk</h2>
            <p className="text-xs text-slate-400 mt-1">
              Semua barang yang terdaftar di gudang.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-3 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama atau SKU..."
                className="border border-slate-200 rounded-xl py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 w-full sm:w-56"
              />
            </div>

            <div className="flex items-center border border-slate-200 rounded-xl px-3">
              <Filter size={16} className="text-slate-400 mr-2" />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="text-sm outline-none py-2.5 bg-transparent"
              >
                <option>Semua</option>
                <option>ATK</option>
                <option>Packaging</option>
                <option>Elektronik</option>
                <option>Lainnya</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-5 py-4">Produk</th>
                <th className="px-5 py-4">SKU</th>
                <th className="px-5 py-4">Kategori</th>
                <th className="px-5 py-4">Stok</th>
                <th className="px-5 py-4">Harga</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Aksi</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-400">
                    Memuat data produk...
                  </td>
                </tr>
              ) : (
                <>
                  {filteredProducts.map((product) => {
                    const isLow = product.quantity <= product.minStock;

                    return (
                      <tr
                        key={product.id}
                        className="border-t border-slate-100 hover:bg-slate-50"
                      >
                        <td className="px-5 py-4 font-semibold">
                          {product.name}
                        </td>
                        <td className="px-5 py-4 text-slate-500">
                          {product.sku}
                        </td>
                        <td className="px-5 py-4">
                          {product.category}
                        </td>
                        <td className="px-5 py-4 font-semibold">
                          {product.quantity} {product.unit}
                        </td>
                        <td className="px-5 py-4">
                          {rupiah(product.price)}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium ${
                              isLow
                                ? "bg-red-50 text-red-600"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {isLow ? "Stok Menipis" : "Tersedia"}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => openEditModal(product)}
                              title="Edit"
                              className="p-2 rounded-lg text-blue-600 hover:bg-blue-50"
                            >
                              <Pencil size={17} />
                            </button>
                            <button
                              onClick={() => deleteProduct(product.id)}
                              title="Hapus"
                              className="p-2 rounded-lg text-red-500 hover:bg-red-50"
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredProducts.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="text-center py-10 text-slate-400"
                      >
                        {products.length === 0
                          ? "Belum ada produk. Silakan tambahkan barang."
                          : "Barang tidak ditemukan."}
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>

        <div className="p-5 text-xs text-slate-400 border-t border-slate-100">
          Menampilkan {filteredProducts.length} dari {products.length} produk.
        </div>
      </section>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="p-5 border-b flex justify-between items-center">
              <div>
                <h2 className="font-bold text-lg">
                  {editingId !== null
                    ? "Edit Barang"
                    : "Tambah Barang Baru"}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Masukkan informasi produk gudang.
                </p>
              </div>

              <button
                onClick={() => setShowModal(false)}
                className="p-2 hover:bg-slate-100 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveProduct} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  SKU / Kode Barang
                </label>
                <div className="relative">
                  <Barcode
                    size={18}
                    className="absolute left-3 top-3 text-slate-400"
                  />
                  <input
                    required
                    value={form.sku}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        sku: e.target.value,
                      }))
                    }
                    className="w-full border rounded-xl py-3 pl-10 pr-3 text-sm outline-none focus:border-blue-500"
                    placeholder="Contoh: BRG007"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Nama Barang
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      name: e.target.value,
                    }))
                  }
                  className="w-full border rounded-xl p-3 text-sm outline-none focus:border-blue-500"
                  placeholder="Masukkan nama barang"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Kategori
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        category: e.target.value,
                      }))
                    }
                    className="w-full border rounded-xl p-3 text-sm bg-white"
                  >
                    <option>ATK</option>
                    <option>Packaging</option>
                    <option>Elektronik</option>
                    <option>Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Satuan
                  </label>
                  <select
                    value={form.unit}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        unit: e.target.value,
                      }))
                    }
                    className="w-full border rounded-xl p-3 text-sm bg-white"
                  >
                    <option>Pcs</option>
                    <option>Rim</option>
                    <option>Box</option>
                    <option>Roll</option>
                    <option>Kg</option>
                    <option>Liter</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Stok
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={form.quantity}
                    onFocus={(e) => {
                      if (e.currentTarget.value === "0") {
                        setForm((prev) => ({
                          ...prev,
                          quantity: "",
                        }));
                      }
                    }}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        quantity: e.target.value,
                      }))
                    }
                    className="w-full border rounded-xl p-3 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Min. Stok
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={form.minStock}
                    onFocus={(e) => {
                      if (e.currentTarget.value === "0") {
                        setForm((prev) => ({
                          ...prev,
                          minStock: "",
                        }));
                      }
                    }}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        minStock: e.target.value,
                      }))
                    }
                    className="w-full border rounded-xl p-3 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Harga
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.price}
                    onFocus={(e) => {
                      if (e.currentTarget.value === "0") {
                        setForm((prev) => ({
                          ...prev,
                          price: "",
                        }));
                      }
                    }}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        price: e.target.value,
                      }))
                    }
                    className="w-full border rounded-xl p-3 text-sm"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                  className="flex-1 border rounded-xl py-3 text-sm font-semibold disabled:opacity-50"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-3 text-sm font-semibold disabled:opacity-50"
                >
                  {saving
                    ? "Menyimpan..."
                    : editingId !== null
                      ? "Simpan Perubahan"
                      : "Simpan Barang"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
