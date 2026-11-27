import { supabase } from "../config/supabaseClient.js";

const D = () => supabase.from("dreams");
const S = () => supabase.from("dream_savings");

const MAKS_TARGET = 1_000_000_000_000;
const rp = (n) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);

// Surplus = total pemasukan - total pengeluaran (semua bulan), sama dengan "Total saldo" di PWA.
// Dana yang sudah ditabung ke dream AKTIF dihitung terpakai. Dream yang sudah tercapai melepas
// dananya kembali, supaya tidak terpotong dua kali saat pembeliannya dicatat sebagai pengeluaran.
export const hitungSurplus = (total, dialokasikan) => ({
  total,
  dialokasikan,
  tersedia: Math.max(0, total - dialokasikan),
  defisit: Math.max(0, dialokasikan - total), // saldo turun di bawah dana yang sudah dialokasikan
});

const jumlah = (rows) => rows.reduce((a, r) => a + Number(r.amount), 0);

const bentuk = (d, saved) => {
  const target = Number(d.target);
  return {
    ...d,
    target,
    saved,
    sisa: Math.max(0, target - saved),
    persen: Math.min(100, Math.floor((saved / target) * 100)),
  };
};

async function totalSaldo() {
  let total = 0;
  for (let from = 0; ; ) {
    const { data, error } = await supabase
      .from("transactions")
      .select("type,amount")
      .order("id")
      .range(from, from + 999);
    if (error) throw error;
    if (!data.length) break;
    for (const x of data) total += (x.type === "pemasukan" ? 1 : -1) * Number(x.amount);
    from += data.length;
  }
  return total;
}

async function semuaDream() {
  const [d, s] = await Promise.all([
    D().select("*").order("created_at", { ascending: false }),
    S().select("dream_id,amount"),
  ]);
  if (d.error) throw d.error;
  if (s.error) throw s.error;
  const per = {};
  for (const x of s.data) per[x.dream_id] = (per[x.dream_id] ?? 0) + Number(x.amount);
  return d.data.map((x) => bentuk(x, per[x.id] ?? 0));
}

async function ambilSurplus(dreams) {
  const list = dreams ?? (await semuaDream());
  const aktif = list.filter((d) => d.status === "aktif").reduce((a, d) => a + d.saved, 0);
  return hitungSurplus(await totalSaldo(), aktif);
}

async function ambilDream(id) {
  const { data, error } = await D().select("*").eq("id", id).single();
  if (error) throw error;
  const s = await S().select("amount").eq("dream_id", id);
  if (s.error) throw s.error;
  return bentuk(data, jumlah(s.data));
}

const bersihNama = (v) => String(v ?? "").trim().replace(/\s+/g, " ");
const cekNama = (nama) => {
  if (!nama) throw new Error("Nama dream wajib diisi");
  if (nama.length > 40) throw new Error("Nama dream maksimal 40 karakter");
};
const cekTarget = (t) => {
  if (!Number.isInteger(t) || t <= 0) throw new Error("Target harus berupa angka bulat lebih dari 0");
  if (t > MAKS_TARGET) throw new Error("Target terlalu besar");
};
const cekAktif = (d, aksi) => {
  if (d.status !== "aktif")
    throw new Error(`Dream yang sudah tercapai disimpan sebagai riwayat dan tidak bisa ${aksi}`);
};

// Tandai tercapai. Syarat status = 'aktif' mencegah achieved_at tertimpa kalau terpanggil dua kali.
async function tandaiTercapai(id) {
  const { error } = await D()
    .update({ status: "tercapai", achieved_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "aktif");
  if (error) throw error;
}

export const DreamModel = {
  async getAll() {
    const dreams = await semuaDream();
    return {
      surplus: await ambilSurplus(dreams),
      aktif: dreams.filter((d) => d.status === "aktif"),
      tercapai: dreams
        .filter((d) => d.status === "tercapai")
        .sort((a, b) => String(b.achieved_at).localeCompare(String(a.achieved_at))),
    };
  },

  // Satu dream beserta riwayat tabungannya, dan surplus yang masih bisa ditabung
  async getById(id) {
    const dream = await ambilDream(id);
    const [{ data, error }, surplus] = await Promise.all([
      S().select("*").eq("dream_id", id).order("created_at", { ascending: false }),
      ambilSurplus(),
    ]);
    if (error) throw error;
    return { dream, savings: data.map((x) => ({ ...x, amount: Number(x.amount) })), surplus };
  },

  async create(body) {
    const name = bersihNama(body?.name);
    const target = Number(body?.target);
    cekNama(name);
    cekTarget(target);
    const { data, error } = await D().insert([{ name, target }]).select().single();
    if (error) throw error;
    return bentuk(data, 0);
  },

  async update(id, body) {
    const dream = await ambilDream(id);
    cekAktif(dream, "diubah");
    const name = body?.name === undefined ? dream.name : bersihNama(body.name);
    const target = body?.target === undefined ? dream.target : Number(body.target);
    cekNama(name);
    cekTarget(target);
    if (target < dream.saved)
      throw new Error(`Target tidak boleh lebih kecil dari tabungan saat ini (${rp(dream.saved)})`);

    const { error } = await D().update({ name, target }).eq("id", id);
    if (error) throw error;
    if (dream.saved >= target) await tandaiTercapai(id);
    return ambilDream(id);
  },

  async remove(id) {
    const dream = await ambilDream(id);
    cekAktif(dream, "dihapus");
    const { error } = await D().delete().eq("id", id);
    if (error) throw error;
  },

  // Tabung sebagian surplus ke dream ini
  async addSaving(id, body) {
    const amount = Number(body?.amount);
    const note = String(body?.note ?? "").trim().slice(0, 60) || null;
    if (!Number.isInteger(amount) || amount <= 0)
      throw new Error("Nominal harus berupa angka bulat lebih dari 0");

    const dream = await ambilDream(id);
    cekAktif(dream, "ditabung lagi");
    if (amount > dream.sisa) throw new Error(`Melebihi sisa target. Sisa yang dibutuhkan ${rp(dream.sisa)}`);
    const { tersedia } = await ambilSurplus();
    if (amount > tersedia) throw new Error(`Surplus yang tersedia hanya ${rp(tersedia)}`);

    const { error } = await S().insert([{ dream_id: id, amount, note }]);
    if (error) throw error;
    const tercapai = dream.saved + amount >= dream.target;
    if (tercapai) await tandaiTercapai(id);
    return { ...(await ambilDream(id)), baru_tercapai: tercapai };
  },

  // Batalkan satu tabungan: dananya kembali ke surplus
  async removeSaving(id, savingId) {
    const dream = await ambilDream(id);
    cekAktif(dream, "diubah tabungannya");
    const { error: e1 } = await S().select("id").eq("id", savingId).eq("dream_id", id).single();
    if (e1) throw e1;
    const { error } = await S().delete().eq("id", savingId).eq("dream_id", id);
    if (error) throw error;
    return ambilDream(id);
  },
};
