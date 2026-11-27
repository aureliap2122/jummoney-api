import { supabase } from "../config/supabaseClient.js";
const t = () => supabase.from("transactions");
const WITH_CAT = "*, categories(name)";
// Daftar tidak membawa kolom image supaya ringan; gambar hanya ikut di detail (getById)
const LIST = "id,date,type,amount,category_id,note,created_at,categories(name)";

// Gambar berupa data URL (jpeg/png/webp). null = hapus gambar, tidak dikirim = tidak diubah.
const MAKS_GAMBAR = 1_500_000; // karakter, sekitar 1 MB gambar
const cekGambar = (body) => {
  const g = body?.image;
  if (g === undefined || g === null) return;
  if (typeof g !== "string" || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(g))
    throw new Error("Format gambar tidak valid");
  if (g.length > MAKS_GAMBAR) throw new Error("Gambar terlalu besar");
};

export const TransactionModel = {
  async getAll(month) {
    let q = t()
      .select(LIST)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false });
    if (month) {
      const [y, m] = month.split("-").map(Number);
      const end = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
      q = q.gte("date", `${month}-01`).lt("date", end);
    }
    const { data, error } = await q;
    if (error) throw error;
    return data;
  },
  async getById(id) {
    const { data, error } = await t().select(WITH_CAT).eq("id", id).single();
    if (error) throw error;
    return data;
  },
  async create(body) {
    cekGambar(body);
    const { data, error } = await t().insert([body]).select(LIST).single();
    if (error) throw error;
    return data;
  },
  async update(id, body) {
    cekGambar(body);
    const { data, error } = await t().update(body).eq("id", id).select(LIST).single();
    if (error) throw error;
    return data;
  },
  async remove(id) {
    const { error } = await t().delete().eq("id", id);
    if (error) throw error;
  },
};