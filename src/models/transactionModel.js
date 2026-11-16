import { supabase } from "../config/supabaseClient.js";
const t = () => supabase.from("transactions");
const WITH_CAT = "*, categories(name)";

export const TransactionModel = {
  async getAll(month) {
    let q = t()
      .select(WITH_CAT)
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
    const { data, error } = await t().insert([body]).select().single();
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