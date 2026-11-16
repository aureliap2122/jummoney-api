import { supabase } from "../config/supabaseClient.js";
const t = () => supabase.from("categories");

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