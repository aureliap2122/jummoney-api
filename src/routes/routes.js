import express from "express";
import {
  CategoryController as C,
  TransactionController as T,
  SummaryController as S,
} from "../controllers/controllers.js";

export const categoryRoutes = express.Router();
categoryRoutes.get("/", C.getAll);
categoryRoutes.get("/:id", C.getById);
categoryRoutes.post("/", C.create);
categoryRoutes.put("/:id", C.update);
categoryRoutes.delete("/:id", C.remove);

export const transactionRoutes = express.Router();
transactionRoutes.get("/", T.getAll);
transactionRoutes.get("/:id", T.getById);
transactionRoutes.post("/", T.create);
transactionRoutes.put("/:id", T.update);
transactionRoutes.delete("/:id", T.remove);

export const summaryRoutes = express.Router();
summaryRoutes.get("/", S.all);
summaryRoutes.get("/:month", S.byMonth);