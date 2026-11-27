import express from "express";
import cors from "cors";
import {
  categoryRoutes,
  transactionRoutes,
  summaryRoutes,
} from "./routes/routes.js";

const app = express();
app.use(cors());
// Gambar transaksi dikirim sebagai data URL (sudah dikecilkan di PWA), jadi batas default 100kb terlalu kecil
app.use(express.json({ limit: "2mb" }));

app.get("/", (req, res) => res.json({ message: "API JumMoney berjalan" }));
app.use("/api/categories", categoryRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/summary", summaryRoutes);

if (!process.env.VERCEL) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`Server jalan di http://localhost:${port}`));
}

export default app;