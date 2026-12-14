import crypto from "crypto";
import mongoose from "mongoose";
import SecondaryUser from "../models/secondaryUserModel.js";
import Organization from "../models/OragnizationModel.js";
import BarSsoSession from "../models/barSsoSessionModel.js";

const HANDOFF_LIFETIME_MS = 60 * 1000;

// POST /api/sUsers/bar-sso/launch
// Creates a single-use code for the separate Bar backend. It deliberately
// returns a code, not the ERP JWT, so the ERP session is never exposed.
export const createBarSsoLaunch = async (req, res) => {
  const { companyId } = req.body;

  if (!mongoose.isValidObjectId(companyId)) {
    return res.status(400).json({ message: "A valid company is required" });
  }

  try {
    const user = await SecondaryUser.findOne({
      _id: req.sUserId,
      organization: companyId,
      isBlocked: false,
    }).lean();

    if (!user) {
      return res.status(403).json({ message: "You cannot access this company" });
    }

    const company = await Organization.findOne({
      _id: companyId,
      isBlocked: { $ne: true },
      isApproved: true,
    }).lean();

    if (!company) {
      return res.status(403).json({ message: "This company is not available" });
    }

    const code = crypto.randomBytes(32).toString("base64url");
    const tokenHash = crypto.createHash("sha256").update(code).digest("hex");

    await BarSsoSession.create({
      tokenHash,
      userId: user._id,
      ownerId: user.primaryUser,
      companyId: company._id,
      permissions: user.permissions || {},
      expiresAt: new Date(Date.now() + HANDOFF_LIFETIME_MS),
    });

    return res.status(201).json({
      code,
      expiresInSeconds: HANDOFF_LIFETIME_MS / 1000,
    });
  } catch (error) {
    console.error("Unable to create Bar SSO handoff", error);
    return res.status(500).json({ message: "Unable to open the Bar application" });
  }
};
