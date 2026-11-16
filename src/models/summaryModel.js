import { supabase } from "../config/supabaseClient.js";

export const SummaryModel = {
  // Total per bulan, bulan terbaru di atas
  async all() {
    const { data, error } = await supabase
      .from("transactions")
      .select("date,type,amount");
    if (error) throw error;
    const m = {};
    for (const x of data) {
      const k = x.date.slice(0, 7);
      m[k] ??= { month: k, pemasukan: 0, pengeluaran: 0, jumlah: 0 };
      m[k][x.type] += Number(x.amount);
      m[k].jumlah++;
    }
    return Object.values(m)
      .map((r) => ({ ...r, saldo: r.pemasukan - r.pengeluaran }))
      .sort((a, b) => b.month.localeCompare(a.month));
  },

  // Rincian satu bulan per kategori
  async byMonth(month) {
    const [y, mo] = month.split("-").map(Number);
    const end = new Date(Date.UTC(y, mo, 1)).toISOString().slice(0, 10);
    const { data, error } = await supabase
      .from("transactions")
      .select("type,amount,categories(name)")
      .gte("date", `${month}-01`)
      .lt("date", end);
    if (error) throw error;

    const res = { month, pemasukan: 0, pengeluaran: 0, saldo: 0, kategori: [] };
    const cat = {};
    for (const x of data) {
      const a = Number(x.amount);
      res[x.type] += a;
      const name = x.categories?.name ?? "Tanpa kategori";
      const key = x.type + name;
      cat[key] ??= { name, type: x.type, total: 0 };
      cat[key].total += a;
    }
    res.saldo = res.pemasukan - res.pengeluaran;
    res.kategori = Object.values(cat).sort((a, b) => b.total - a.total);
    return res;
  },
};