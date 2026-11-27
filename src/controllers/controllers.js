import { CategoryModel } from "../models/categoryModel.js";
import { TransactionModel } from "../models/transactionModel.js";
import { SummaryModel } from "../models/summaryModel.js";
import { DreamModel } from "../models/dreamModel.js";

const wrap = (fn, status = 200) => async (req, res) => {
  try {
    const data = await fn(req);
    res.status(status).json(data ?? { message: "OK" });
  } catch (e) {
    res.status(e.code === "PGRST116" ? 404 : 400).json({ message: e.message });
  }
};

export const CategoryController = {
  getAll: wrap(() => CategoryModel.getAll()),
  getById: wrap((r) => CategoryModel.getById(r.params.id)),
  create: wrap((r) => CategoryModel.create(r.body), 201),
  update: wrap((r) => CategoryModel.update(r.params.id, r.body)),
  remove: wrap((r) => CategoryModel.remove(r.params.id)),
};

export const TransactionController = {
  getAll: wrap((r) => TransactionModel.getAll(r.query.month)),
  getById: wrap((r) => TransactionModel.getById(r.params.id)),
  create: wrap((r) => TransactionModel.create(r.body), 201),
  update: wrap((r) => TransactionModel.update(r.params.id, r.body)),
  remove: wrap((r) => TransactionModel.remove(r.params.id)),
};

export const SummaryController = {
  all: wrap(() => SummaryModel.all()),
  byMonth: wrap((r) => SummaryModel.byMonth(r.params.month)),
};

export const DreamController = {
  getAll: wrap(() => DreamModel.getAll()),
  getById: wrap((r) => DreamModel.getById(r.params.id)),
  create: wrap((r) => DreamModel.create(r.body), 201),
  update: wrap((r) => DreamModel.update(r.params.id, r.body)),
  remove: wrap((r) => DreamModel.remove(r.params.id)),
  addSaving: wrap((r) => DreamModel.addSaving(r.params.id, r.body), 201),
  removeSaving: wrap((r) => DreamModel.removeSaving(r.params.id, r.params.savingId)),
};