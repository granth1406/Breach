import User from "../models/User.js";
import OTP from "../models/OTP.js";
import RefreshToken from "../models/RefreshToken.js";

import { sendOTPEmail } from "../utils/mail.js";
import { comparePassword, hashPassword } from "../utils/hash.js";
import { generateOTP } from "../utils/otp.js";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../utils/jwt.js";

const OTP_EXPIRY_MS = 10 * 60 * 1000;
const REFRESH_TOKEN_EXPIRY_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const normalizeEmail = (email) =>
  typeof email === "string" ? email.trim().toLowerCase() : "";

const normalizeUsername = (username) =>
  typeof username === "string" ? username.trim().toLowerCase() : "";

const sanitizeUser = (user) => {
  if (!user) {
    return null;
  }

  const sanitizedUser =
    typeof user.toObject === "function" ? user.toObject() : { ...user };

  delete sanitizedUser.password;

  return sanitizedUser;
};

const isDuplicateKeyError = (error) => error?.code === 11000;

class AuthService {
  async register(userData) {
    const name = typeof userData?.name === "string" ? userData.name.trim() : "";
    const email = normalizeEmail(userData?.email);
    const username = normalizeUsername(userData?.username);
    const password = userData?.password;

    if (!name || !email || !password) {
      throw new Error("Name, email and password are required");
    }

    const [existingUser, existingUsername] = await Promise.all([
      User.findOne({ email }),
      username ? User.findOne({ username }) : Promise.resolve(null),
    ]);

    if (existingUser) {
      throw new Error("Email already exists");
    }

    if (existingUsername) {
      throw new Error("Username already exists");
    }

    const hashedPassword = await hashPassword(password);
    let user;

    try {
      user = await User.create({
        name,
        ...(username ? { username } : {}),
        email,
        password: hashedPassword,
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        if (error.keyPattern?.email) {
          throw new Error("Email already exists");
        }

        if (error.keyPattern?.username) {
          throw new Error("Username already exists");
        }
      }

      throw error;
    }

    const otp = generateOTP();
    const emailDelivery = await (async () => {
      try {
        await OTP.deleteMany({
          email: user.email,
          purpose: "email_verification",
        });

        await OTP.create({
          email: user.email,
          otp: await hashPassword(otp),
          purpose: "email_verification",
          expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
        });

        return await sendOTPEmail(user.email, otp, user.name);
      } catch (error) {
        await OTP.deleteMany({
          email: user.email,
          purpose: "email_verification",
        });

        throw error;
      }
    })();

    return {
      message: "Registration successful. Please verify your email.",
      ...(process.env.NODE_ENV !== "production" && emailDelivery?.skipped
        ? { debugOtp: otp }
        : {}),
    };
  }

  async login(userData) {
    const email = normalizeEmail(userData?.email);
    const password = userData?.password;
    const otp = userData?.otp;

    if (!email || !password) {
      throw new Error("Invalid email or password");
    }

    const user = await User.findOne({
      email,
    });

    if (!user) {
      throw new Error("Invalid email or password");
    }

    if (!user.isActive) {
      throw new Error("Account has been disabled");
    }

    if (user.provider !== "local") {
      throw new Error(`Please login using ${user.provider}`);
    }

    if (!user.password) {
      throw new Error("Invalid email or password");
    }

    const isPasswordCorrect = await comparePassword(
      password,
      user.password,
    );

    if (!isPasswordCorrect) {
      throw new Error("Invalid email or password");
    }

    if (!user.emailVerified) {
      throw new Error("Please verify your email before logging in");
    }

    let otpRecord = await OTP.findOne({
      email,
      purpose: "login",
    });

    if (!otp || !otpRecord) {
      await OTP.deleteMany({
        email,
        purpose: "login",
      });

      const newOTP = generateOTP();
      await OTP.create({
        email,
        otp: await hashPassword(newOTP),
        purpose: "login",
        expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
      });

      await sendOTPEmail(email, newOTP, user.name);

      const error = new Error("OTP is required. A new login code has been sent to your email.");
      error.status = 400;
      if (process.env.NODE_ENV !== "production") {
        error.debugOtp = newOTP;
      }
      throw error;
    }

    if (otpRecord.expiresAt < new Date()) {
      await OTP.deleteOne({ _id: otpRecord._id });

      const newOTP = generateOTP();
      await OTP.create({
        email,
        otp: await hashPassword(newOTP),
        purpose: "login",
        expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
      });

      await sendOTPEmail(email, newOTP, user.name);

      const error = new Error("OTP has expired. A new login code has been sent to your email.");
      error.status = 400;
      if (process.env.NODE_ENV !== "production") {
        error.debugOtp = newOTP;
      }
      throw error;
    }

    const isOTPValid = await comparePassword(otp, otpRecord.otp);

    if (!isOTPValid) {
      await OTP.updateOne(
        { _id: otpRecord._id },
        { $inc: { attempts: 1 } },
      );

      if ((otpRecord.attempts || 0) + 1 >= MAX_OTP_ATTEMPTS) {
        await OTP.deleteOne({ _id: otpRecord._id });
      }

      const error = new Error("Invalid OTP");
      error.status = 400;
      throw error;
    }

    await OTP.deleteOne({ _id: otpRecord._id });

    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          lastLogin: new Date(),
        },
      },
    );

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    await RefreshToken.deleteMany({
      userId: user._id,
    });

    await RefreshToken.create({
      userId: user._id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRY_MS),
    });

    return {
      user: sanitizeUser(user),
      accessToken,
      refreshToken,
    };
  }

  async logout(refreshToken) {
    if (!refreshToken) {
      throw new Error("Refresh token is required");
    }

    await RefreshToken.deleteOne({
      token: refreshToken,
    });

    return {
      message: "Successfully Logged Out",
    };
  }

  async refreshToken(refreshToken) {
    if (!refreshToken) {
      throw new Error("Refresh token is required");
    }

    let payload;

    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw new Error("Invalid or expired refresh token");
    }

    const storedToken = await RefreshToken.findOneAndUpdate(
      {
        token: refreshToken,
        revoked: false,
      },
      {
        $set: {
          revoked: true,
        },
      },
      {
        new: true,
      },
    );

    if (!storedToken) {
      throw new Error("Invalid refresh token");
    }

    const user = await User.findById(payload.id);

    if (!user) {
      await RefreshToken.deleteOne({
        _id: storedToken._id,
      });

      throw new Error("User not found");
    }

    if (!user.isActive) {
      await RefreshToken.deleteOne({
        _id: storedToken._id,
      });

      throw new Error("Account has been disabled");
    }

    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    await RefreshToken.deleteMany({
      userId: user._id,
    });

    await RefreshToken.create({
      userId: user._id,
      token: newRefreshToken,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRY_MS),
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  }

  // Email Verification
  async verifyEmail(email, otp) {
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !otp) {
      throw new Error("Invalid OTP");
    }

    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      throw new Error("User not found");
    }

    if (user.emailVerified) {
      throw new Error("Email is already verified");
    }

    const otpRecord = await OTP.findOne({
      email: normalizedEmail,
      purpose: "email_verification",
    });

    if (!otpRecord) {
      throw new Error("Invalid OTP");
    }

    if (otpRecord.expiresAt < new Date()) {
      await OTP.deleteOne({
        _id: otpRecord._id,
      });

      throw new Error("OTP has expired");
    }

    if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
      await OTP.deleteOne({
        _id: otpRecord._id,
      });

      throw new Error("OTP has expired");
    }

    const isOTPValid = await comparePassword(otp, otpRecord.otp);

    if (!isOTPValid) {
      await OTP.updateOne(
        {
          _id: otpRecord._id,
        },
        {
          $inc: {
            attempts: 1,
          },
        },
      );

      if (otpRecord.attempts + 1 >= MAX_OTP_ATTEMPTS) {
        await OTP.deleteOne({
          _id: otpRecord._id,
        });
      }

      throw new Error("Invalid OTP");
    }

    user.emailVerified = true;

    await user.save();

    await OTP.deleteOne({
      _id: otpRecord._id,
    });

    return {
      message: "Email verified successfully",
    };
  }

  async resendOTP(email) {
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail) {
      throw new Error("Email is required");
    }

    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      throw new Error("User not found");
    }

    if (user.emailVerified) {
      throw new Error("Email is already verified");
    }

    await OTP.deleteMany({
      email: normalizedEmail,
      purpose: "email_verification",
    });

    const otp = generateOTP();
    const emailDelivery = await (async () => {
      try {
        await OTP.deleteMany({
          email: normalizedEmail,
          purpose: "email_verification",
        });

        await OTP.create({
          email: normalizedEmail,
          otp: await hashPassword(otp),
          purpose: "email_verification",
          expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
        });

        return await sendOTPEmail(normalizedEmail, otp, user.name);
      } catch (error) {
        await OTP.deleteMany({
          email: normalizedEmail,
          purpose: "email_verification",
        });

        throw error;
      }
    })();

    return {
      message: "OTP sent successfully",
      ...(process.env.NODE_ENV !== "production" && emailDelivery?.skipped
        ? { debugOtp: otp }
        : {}),
    };
  }

  // Password Reset
  async forgotPassword(email) {
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail) {
      throw new Error("Email is required");
    }

    const user = await User.findOne({ email: normalizedEmail });

    if (!user || user.provider !== "local" || !user.password || !user.isActive) {
      return {
        message: "If an account exists, a password reset OTP will be sent",
      };
    }

    await OTP.deleteMany({
      email: normalizedEmail,
      purpose: "password_reset",
    });

    const otp = generateOTP();

    await OTP.create({
      email: normalizedEmail,
      otp: await hashPassword(otp),
      purpose: "password_reset",
      expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
    });

    await sendOTPEmail(normalizedEmail, otp, user.name);

    return {
      message: "Password reset OTP sent successfully",
    };
  }

  async resetPassword(resetData) {
    const email = normalizeEmail(resetData?.email);
    const otp = resetData?.otp;
    const newPassword = resetData?.newPassword;

    if (!email || !otp || !newPassword) {
      throw new Error("Email, OTP and new password are required");
    }

    const user = await User.findOne({ email });

    if (!user) {
      throw new Error("User not found");
    }

    if (user.provider !== "local" || !user.password) {
      throw new Error("Password reset is not available for this account");
    }

    const otpRecord = await OTP.findOne({
      email,
      purpose: "password_reset",
    });

    if (!otpRecord) {
      throw new Error("Invalid OTP");
    }

    if (otpRecord.expiresAt < new Date()) {
      await OTP.deleteOne({
        _id: otpRecord._id,
      });

      throw new Error("OTP has expired");
    }

    if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
      await OTP.deleteOne({
        _id: otpRecord._id,
      });

      throw new Error("OTP has expired");
    }

    const isOTPValid = await comparePassword(otp, otpRecord.otp);

    if (!isOTPValid) {
      await OTP.updateOne(
        {
          _id: otpRecord._id,
        },
        {
          $inc: {
            attempts: 1,
          },
        },
      );

      if (otpRecord.attempts + 1 >= MAX_OTP_ATTEMPTS) {
        await OTP.deleteOne({
          _id: otpRecord._id,
        });
      }

      throw new Error("Invalid OTP");
    }

    const samePassword = await comparePassword(newPassword, user.password);

    if (samePassword) {
      throw new Error(
        "New password cannot be the same as the current password",
      );
    }

    user.password = await hashPassword(newPassword);

    await user.save();

    await OTP.deleteOne({
      _id: otpRecord._id,
    });

    await RefreshToken.deleteMany({
      userId: user._id,
    });

    return {
      message: "Password reset successfully",
    };
  }

  // OAuth
  async googleLogin(profile) {
    const email = normalizeEmail(profile.emails?.[0]?.value);
    const name = profile.displayName || profile.name?.givenName || "Google User";
    const providerId = profile.id;
    const avatar = profile.photos?.[0]?.value || "";

    if (!email) {
      throw new Error("Email not provided by Google");
    }

    let user = await User.findOne({ email });

    if (user) {
      if (user.provider !== "google") {
        throw new Error(`Account already exists. Please login using ${user.provider}`);
      }
      user.providerId = providerId;
      if (avatar && !user.avatar) user.avatar = avatar;
      user.lastLogin = new Date();
      await user.save();
    } else {
      user = await User.create({
        name,
        email,
        provider: "google",
        providerId,
        avatar,
        emailVerified: true,
      });
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    await RefreshToken.deleteMany({ userId: user._id });
    await RefreshToken.create({
      userId: user._id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRY_MS),
    });

    return {
      user: sanitizeUser(user),
      accessToken,
      refreshToken,
    };
  }

  async githubLogin(profile) {
    const email = normalizeEmail(profile.emails?.[0]?.value || (profile.username ? `${profile.username}@github.com` : ""));
    const name = profile.displayName || profile.username || "GitHub User";
    const providerId = profile.id;
    const avatar = profile.photos?.[0]?.value || "";

    if (!email) {
      throw new Error("Email not provided by GitHub");
    }

    let user = await User.findOne({ email });

    if (user) {
      if (user.provider !== "github") {
        throw new Error(`Account already exists. Please login using ${user.provider}`);
      }
      user.providerId = providerId;
      if (avatar && !user.avatar) user.avatar = avatar;
      user.lastLogin = new Date();
      await user.save();
    } else {
      user = await User.create({
        name,
        email,
        username: profile.username ? normalizeUsername(profile.username) : undefined,
        provider: "github",
        providerId,
        avatar,
        emailVerified: true,
      });
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    await RefreshToken.deleteMany({ userId: user._id });
    await RefreshToken.create({
      userId: user._id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRY_MS),
    });

    return {
      user: sanitizeUser(user),
      accessToken,
      refreshToken,
    };
  }
}

export default new AuthService();
