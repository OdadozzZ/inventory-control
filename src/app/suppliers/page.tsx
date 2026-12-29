"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Building2,
  Phone,
  Mail,
  MapPin,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

type Supplier = {
  id: number;
  name: string;
  contact: string | null;
  email: string | null;
  address: string | null;
};

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");

  async function fetchSuppliers() {
    setLoading(true);

    const { data, error } = await supabase
      .from("suppliers")
      .select("*")
      .order("id", { ascending: false });

    if (error) {
      alert("Gagal mengambil data supplier: " + error.message);
    } else {
      setSuppliers(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const filteredSuppliers = suppliers.filter((supplier) =>
    `${supplier.name} ${supplier.contact || ""} ${supplier.email || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  function resetForm() {
    setName("");
    setContact("");
    setEmail("");
    setAddress("");
    setEditingId(null);
    setShowForm(false);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);

    const supplierData = {
      name: name.trim(),
      contact: contact.trim(),
      email: email.trim(),
      address: address.trim(),
    };

    let error;

    if (editingId !== null) {
      const result = await supabase
        .from("suppliers")
        .update(supplierData)
        .eq("id", editingId);

      error = result.error;
    } else {
      const result = await supabase
        .from("suppliers")
        .insert([supplierData]);

      error = result.error;
    }

    setSaving(false);

    if (error) {
      alert("Gagal menyimpan supplier: " + error.message);
      return;
    }

    alert(
      editingId !== null
        ? "Supplier berhasil diperbarui!"
        : "Supplier berhasil ditambahkan!"
    );

    resetForm();
    fetchSuppliers();
  }

  function handleEdit(supplier: Supplier) {
    setEditingId(supplier.id);
    setName(supplier.name);
    setContact(supplier.contact || "");
    setEmail(supplier.email || "");
    setAddress(supplier.address || "");
    setShowForm(true);
  }

  async function handleDelete(id: number) {
    if (!confirm("Apakah kamu yakin ingin menghapus supplier ini?")) {
      return;
    }

    const { error } = await supabase
      .from("suppliers")
      .delete()
      .eq("id", id);

    if (error) {
      alert("Gagal menghapus supplier: " + error.message);
      return;
    }

    alert("Supplier berhasil dihapus!");
    fetchSuppliers();
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-7xl">
        <a
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600"
        >
          <ArrowLeft size={16} />
          Kembali ke Dashboard
        </a>

        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-blue-100 p-4 text-blue-600">
              <Building2 size={30} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-800">
                Data Supplier
              </h1>
              <p className="text-sm text-slate-500">
                Kelola informasi pemasok barang gudang.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={18} />
            Tambah Supplier
          </button>
        </div>

        <div className="mb-6 grid gap-5 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Supplier</p>
            <p className="mt-2 text-3xl font-bold text-slate-800">
              {suppliers.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Supplier Terdaftar</p>
            <p className="mt-2 text-3xl font-bold text-green-600">
              {suppliers.length}
            </p>
          </div>
        </div>

        {showForm && (
          <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800">
                {editingId !== null
                  ? "Edit Supplier"
                  : "Tambah Supplier Baru"}
              </h2>

              <button
                onClick={resetForm}
                className="text-slate-400 hover:text-red-500"
              >
                <X size={22} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="grid gap-5 md:grid-cols-2"
            >
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Nama Perusahaan
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: PT Maju Jaya"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Nomor Telepon
                </label>
                <input
                  required
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="supplier@email.com"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Alamat
                </label>
                <input
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Kota atau alamat supplier"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex gap-3 md:col-span-2">
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={saving}
                  className="flex-1 rounded-xl border border-slate-300 px-5 py-3 font-medium text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving
                    ? "Menyimpan..."
                    : editingId !== null
                      ? "Simpan Perubahan"
                      : "Simpan Supplier"}
                </button>
              </div>
            </form>
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-slate-800">
              Daftar Supplier
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Informasi seluruh pemasok yang terdaftar.
            </p>
          </div>

          <div className="relative mb-5">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama supplier..."
              className="w-full rounded-xl border border-slate-300 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
            />
          </div>

          {loading ? (
            <p className="py-10 text-center text-sm text-slate-400">
              Memuat data supplier...
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredSuppliers.map((supplier) => (
                <div
                  key={supplier.id}
                  className="rounded-xl border border-slate-200 p-5 transition hover:border-blue-300 hover:shadow-sm"
                >
                  <div className="mb-4 flex items-start justify-between">
                    <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                      <Building2 size={23} />
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(supplier)}
                        title="Edit"
                        className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        onClick={() => handleDelete(supplier.id)}
                        title="Hapus"
                        className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>

                  <h3 className="mb-4 font-semibold text-slate-800">
                    {supplier.name}
                  </h3>

                  <div className="space-y-3 text-sm text-slate-500">
                    <p className="flex items-center gap-2">
                      <Phone size={16} />
                      {supplier.contact || "-"}
                    </p>

                    <p className="flex items-center gap-2 break-all">
                      <Mail size={16} />
                      {supplier.email || "-"}
                    </p>

                    <p className="flex items-center gap-2">
                      <MapPin size={16} />
                      {supplier.address || "-"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && filteredSuppliers.length === 0 && (
            <p className="py-10 text-center text-sm text-slate-400">
              Supplier tidak ditemukan.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}