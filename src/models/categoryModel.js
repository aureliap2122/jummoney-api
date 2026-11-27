import { supabase } from "../config/supabaseClient.js";
const t = () => supabase.from("categories");
const TIPE = ["pemasukan", "pengeluaran"];

export const CategoryModel = {
  async getAll() {
    const { data, error } = await t().select("*").order("name");
    if (error) throw error;
    return data;
  },
  async getById(id) {
    const { data, error } = await t().select("*").eq("id", id).single();
    if (error) throw error;
    return data;
  },
  async create(body) {
    const name = String(body?.name ?? "").trim().replace(/\s+/g, " ");
    const type = body?.type;
    if (!name) throw new Error("Nama kategori wajib diisi");
    if (name.length > 30) throw new Error("Nama kategori maksimal 30 karakter");
    if (!TIPE.includes(type))
      throw new Error("Jenis kategori harus pemasukan atau pengeluaran");

    // Tolak nama yang sama (tanpa membedakan huruf besar/kecil) pada jenis yang sama
    const { data: sama, error: e1 } = await t().select("name").eq("type", type);
    if (e1) throw e1;
    if (sama.some((c) => c.name.toLowerCase() === name.toLowerCase()))
      throw new Error("Kategori sudah ada");

    const { data, error } = await t().insert([{ name, type }]).select().single();
    if (error) throw error;
    return data;
  },
  async update(id, body) {
    const { data, error } = await t().update(body).eq("id", id).select().single();
    if (error) throw error;
    return data;
  },
  async remove(id) {
    const { error } = await t().delete().eq("id", id);
    if (error) throw error;
  },
};