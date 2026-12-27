import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      const error = new Error("Authentication required");
      error.status = 401;
      return next(error);
    }

    const token = authHeader.split(" ")[1];
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      const error = new Error("Invalid or expired token");
      error.status = 401;
      return next(error);
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      const error = new Error("User not found");
      error.status = 401;
      return next(error);
    }

    if (!user.isActive) {
      const error = new Error("Account has been disabled");
      error.status = 401;
      return next(error);
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

export const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      const error = new Error("Authentication required");
      error.status = 401;
      return next(error);
    }
    if (!roles.includes(req.user.role)) {
      const error = new Error("Access denied");
      error.status = 403;
      return next(error);
    }
    next();
  };
};
