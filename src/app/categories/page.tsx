
"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Tags,
  Plus,
  Search,
  Pencil,
  Trash2,
  ArrowLeft,
  X,
  RefreshCw,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

type Category = {
  id: number;
  name: string;
  description: string | null;
  created_at: string;
  productCount: number;
};

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingOldName, setEditingOldName] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function fetchCategories() {
    setLoading(true);

    const [categoryResult, productResult] = await Promise.all([
      supabase
        .from("categories")
        .select("*")
        .order("name"),

      supabase
        .from("products")
        .select("category"),
    ]);

    if (categoryResult.error || productResult.error) {
      setMessage(
        "Gagal mengambil data: " +
          (categoryResult.error?.message ||
            productResult.error?.message)
      );
      setLoading(false);
      return;
    }

    const productRows = productResult.data || [];

    const formatted: Category[] = (categoryResult.data || []).map(
      (category) => ({
        ...category,
        productCount: productRows.filter(
          (product) => product.category === category.name
        ).length,
      })
    );

    setCategories(formatted);
    setLoading(false);
  }

  useEffect(() => {
    fetchCategories();
  }, []);

  function resetForm() {
    setName("");
    setDescription("");
    setEditingId(null);
    setEditingOldName("");
  }

  function handleEdit(category: Category) {
    setEditingId(category.id);
    setEditingOldName(category.name);
    setName(category.name);
    setDescription(category.description || "");
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    const cleanName = name.trim();

    if (!cleanName) {
      setMessage("Nama kategori wajib diisi.");
      return;
    }

    if (
      categories.some(
        (category) =>
          category.name.toLowerCase() === cleanName.toLowerCase() &&
          category.id !== editingId
      )
    ) {
      setMessage("Kategori tersebut sudah tersedia.");
      return;
    }

    setSaving(true);

    if (editingId !== null) {
      const { error: categoryError } = await supabase
        .from("categories")
        .update({
          name: cleanName,
          description: description.trim() || null,
        })
        .eq("id", editingId);

      if (categoryError) {
        setMessage("Gagal mengedit kategori: " + categoryError.message);
        setSaving(false);
        return;
      }

      if (editingOldName !== cleanName) {
        const { error: productError } = await supabase
          .from("products")
          .update({ category: cleanName })
          .eq("category", editingOldName);

        if (productError) {
          await supabase
            .from("categories")
            .update({ name: editingOldName })
            .eq("id", editingId);

          setMessage(
            "Gagal memperbarui kategori produk: " +
              productError.message
          );
          await fetchCategories();
          setSaving(false);
          return;
        }
      }

      setMessage("Kategori berhasil diperbarui.");
    } else {
      const { error } = await supabase
        .from("categories")
        .insert({
          name: cleanName,
          description: description.trim() || null,
        });

      if (error) {
        setMessage("Gagal menambahkan kategori: " + error.message);
        setSaving(false);
        return;
      }

      setMessage("Kategori berhasil ditambahkan.");
    }

    resetForm();
    await fetchCategories();
    setSaving(false);
  }

  async function handleDelete(category: Category) {
    if (category.productCount > 0) {
      setMessage(
        `Kategori ${category.name} masih digunakan oleh ${category.productCount} produk. Ubah kategori produk terlebih dahulu.`
      );
      return;
    }

    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menghapus kategori "${category.name}"?`
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", category.id);

    if (error) {
      setMessage("Gagal menghapus kategori: " + error.message);
      return;
    }

    setMessage("Kategori berhasil dihapus.");
    await fetchCategories();
  }

  const filteredCategories = categories.filter((category) =>
    category.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-slate-50 p-5 md:p-8 text-slate-800">
      <div className="max-w-6xl mx-auto">

        <a
          href="/"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600 mb-6"
        >
          <ArrowLeft size={17} />
          Kembali ke Dashboard
        </a>

        <header className="flex items-center gap-4 mb-8">
          <div className="bg-blue-100 text-blue-600 p-4 rounded-2xl">
            <Tags size={30} />
          </div>

          <div>
            <h1 className="text-2xl font-bold">
              Manajemen Kategori
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Kelola pengelompokan barang di gudang.
            </p>
          </div>
        </header>

        {/* RINGKASAN */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-7">
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <p className="text-sm text-slate-500">
              Total Kategori
            </p>
            <h2 className="text-3xl font-bold mt-3">
              {loading ? "..." : categories.length}
            </h2>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <p className="text-sm text-slate-500">
              Total Produk dalam Kategori
            </p>
            <h2 className="text-3xl font-bold mt-3">
              {loading
                ? "..."
                : categories.reduce(
                    (total, category) =>
                      total + category.productCount,
                    0
                  )}
            </h2>
          </div>
        </section>

        {/* FORM */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 mb-7">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold">
              {editingId !== null
                ? "Edit Kategori"
                : "Tambah Kategori"}
            </h2>

            {editingId !== null && (
              <button
                type="button"
                onClick={resetForm}
                className="flex items-center gap-1 text-sm text-red-500"
              >
                <X size={16} />
                Batal
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium mb-2">
                Nama Kategori
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Elektronik"
                className="w-full border border-slate-300 rounded-xl p-3 text-sm outline-none focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Deskripsi
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Deskripsi kategori (opsional)"
                rows={3}
                className="w-full border border-slate-300 rounded-xl p-3 text-sm outline-none focus:border-blue-500"
              />
            </div>

            {message && (
              <p className="bg-slate-100 rounded-xl p-3 text-sm">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl p-3 font-semibold"
            >
              {editingId !== null ? (
                <Pencil size={18} />
              ) : (
                <Plus size={18} />
              )}
              {saving
                ? "Menyimpan..."
                : editingId !== null
                ? "Simpan Perubahan"
                : "Tambah Kategori"}
            </button>
          </form>
        </section>

        {/* DAFTAR KATEGORI */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
            <h2 className="text-lg font-bold">
              Daftar Kategori
            </h2>

            <button
              onClick={fetchCategories}
              className="flex items-center gap-2 text-sm text-blue-600"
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
              placeholder="Cari kategori..."
              className="w-full border border-slate-300 rounded-xl py-3 pl-10 pr-3 text-sm"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="bg-slate-50 text-slate-500 border-b">
                  <th className="p-3">Nama Kategori</th>
                  <th className="p-3">Deskripsi</th>
                  <th className="p-3">Jumlah Produk</th>
                  <th className="p-3">Tanggal Dibuat</th>
                  <th className="p-3">Aksi</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="text-center p-8 text-slate-400">
                      Memuat data...
                    </td>
                  </tr>
                ) : filteredCategories.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center p-8 text-slate-400">
                      Belum ada kategori ditemukan.
                    </td>
                  </tr>
                ) : (
                  filteredCategories.map((category) => (
                    <tr
                      key={category.id}
                      className="border-b last:border-0"
                    >
                      <td className="p-3 font-semibold">
                        {category.name}
                      </td>

                      <td className="p-3 text-slate-500">
                        {category.description || "-"}
                      </td>

                      <td className="p-3">
                        <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-semibold">
                          {category.productCount} produk
                        </span>
                      </td>

                      <td className="p-3 whitespace-nowrap text-slate-500">
                        {new Date(category.created_at).toLocaleDateString(
                          "id-ID"
                        )}
                      </td>

                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleEdit(category)}
                            title="Edit kategori"
                            className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            onClick={() => handleDelete(category)}
                            title="Hapus kategori"
                            className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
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
