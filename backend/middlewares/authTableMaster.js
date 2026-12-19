import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import SecondaryUser from "../models/secondaryUserModel.js";
import Organization from "../models/OragnizationModel.js";
import Table from "../models/TableModel.js";
import { authSecondary } from "./authSecUsers.js";

// Only the existing Table Master routes accept Bar bearer sessions. All other
// ERP routes retain their original authentication and subscription checks.
export async function authorizeTableCompany(req, res, next, claims) {
  try {
    let companyId = claims?.companyId || req.params.cmp_id;
    if (!companyId && req.params.id) {
      if (!mongoose.isObjectIdOrHexString(req.params.id)) return res.status(400).json({ message: "Invalid table ID format" });
      const table = await Table.findById(req.params.id).select("cmp_id").lean();
      if (!table) return res.status(404).json({ message: "Table not found" });
      companyId = String(table.cmp_id);
    }
    if (!mongoose.isObjectIdOrHexString(companyId)) return res.status(400).json({ message: "A valid company is required" });
    const supplied = [req.params.cmp_id, req.query?.companyId, req.body?.companyId, req.body?.cmp_id];
    if (supplied.some((id) => id !== undefined && (typeof id !== 'string' || id.toLowerCase() !== String(companyId).toLowerCase()))) {
      return res.status(403).json({ message: "Company access denied", code: "COMPANY_SCOPE_MISMATCH" });
    }
    const user = await SecondaryUser.findOne({ _id: claims?.userId || req.sUserId, organization: companyId, isBlocked: { $ne: true }, ...(claims && { primaryUser: claims.ownerId }) }).lean();
    if (!user) return res.status(403).json({ message: "Company access denied" });
    const company = await Organization.findOne({ _id: companyId, owner: user.primaryUser, isBlocked: { $ne: true }, ...(claims && { isApproved: true }) }).lean();
    if (!company) return res.status(403).json({ message: "Company access denied" });
    req.tableCompanyId = companyId;
    req.owner = user.primaryUser;
    req.sUserId = user._id;
    return next();
  } catch (error) { return next(error); }
}

export function authTableMaster(req, res, next) {
  const authorization = req.headers.authorization;
  if (!authorization) return authSecondary(req, res, () => authorizeTableCompany(req, res, next));
  if (!authorization.startsWith('Bearer ')) return res.status(401).json({ message: "Invalid table authorization" });
  if (!process.env.JWT_SECRET_KEY_BAR) return res.status(503).json({ message: "Bar table authorization is not configured" });
  try {
    const claims = jwt.verify(authorization.slice(7), process.env.JWT_SECRET_KEY_BAR, { algorithms: ['HS256'] });
    if (!claims || typeof claims !== 'object' || !['userId', 'ownerId', 'companyId'].every((key) => typeof claims[key] === 'string' && mongoose.isObjectIdOrHexString(claims[key]))) {
      return res.status(401).json({ message: "Invalid table authorization" });
    }
    return authorizeTableCompany(req, res, next, claims);
  } catch { return res.status(401).json({ message: "Invalid table authorization" }); }
}
