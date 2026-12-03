import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../src/models/loginmodel.js";

const userAuth = async (req, res, next) => {
  const token = req.cookies?.token;
  if (!token) return res.status(401).json({ success: false, message: "Not Authorized. Login Again" });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    if (!mongoose.isValidObjectId(payload?.id)) throw new Error("Invalid token subject");
    const user = await User.findById(payload.id).select("passwordChangedAt sessionVersion").lean();
    if (!user) throw new Error("Account no longer exists");
    if ((payload.sv ?? 0) !== (user.sessionVersion ?? 0)) {
      throw new Error("Session revoked");
    }
    req.userId = String(payload.id);
    next();
  } catch {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
};
export default userAuth;
