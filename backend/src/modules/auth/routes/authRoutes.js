import { Router } from "express";

import passport from "passport";
import {
	forgotPassword,
	login,
	logout,
	refreshToken,
	register,
	resendOTP,
	resetPassword,
	verifyEmail,
	getMe,
	getCookieOptions,
} from "../controllers/authControllers.js";
import {
	forgotPasswordValidator,
	loginValidator,
	registerValidator,
	resendOTPValidator,
	resetPasswordValidator,
	verifyEmailValidator,
} from "../validators/validators.js";
import {
	authIdentityLimiter,
	authIpLimiter,
} from "../middleware/rateLimiters.js";
import { validateRequest } from "../middleware/validate.js";
import { authenticate } from "../middleware/authenticate.js";

const router = Router();

router.use(authIpLimiter);

router.post("/register", registerValidator, validateRequest, authIdentityLimiter, register);
router.post("/login", loginValidator, validateRequest, authIdentityLimiter, login);
router.post("/logout", logout);
router.post("/refresh-token", refreshToken);
router.post("/verify-email", verifyEmailValidator, validateRequest, verifyEmail);
router.post("/resend-otp", resendOTPValidator, validateRequest, resendOTP);
router.post("/forgot-password", forgotPasswordValidator, validateRequest, forgotPassword);
router.post("/reset-password", resetPasswordValidator, validateRequest, resetPassword);

// Profile
router.get("/me", authenticate, getMe);

// OAuth Routes
router.get("/google", (req, res, next) => {
    passport.authenticate("google", { scope: ["profile", "email"] })(req, res, next);
});
router.get(
    "/google/callback",
    (req, res, next) => {
        passport.authenticate("google", { session: false, failureRedirect: `${process.env.CLIENT_URL || "http://localhost:5173"}/login?error=OAuthFailed` })(req, res, next);
    },
    (req, res) => {
        const { accessToken, refreshToken } = req.user;
        res.cookie("refreshToken", refreshToken, getCookieOptions());
        res.redirect(`${process.env.CLIENT_URL || "http://localhost:5173"}/oauth-success?token=${accessToken}`);
    }
);

router.get("/github", (req, res, next) => {
    passport.authenticate("github", { scope: ["user:email"] })(req, res, next);
});
router.get(
    "/github/callback",
    (req, res, next) => {
        passport.authenticate("github", { session: false, failureRedirect: `${process.env.CLIENT_URL || "http://localhost:5173"}/login?error=OAuthFailed` })(req, res, next);
    },
    (req, res) => {
        const { accessToken, refreshToken } = req.user;
        res.cookie("refreshToken", refreshToken, getCookieOptions());
        res.redirect(`${process.env.CLIENT_URL || "http://localhost:5173"}/oauth-success?token=${accessToken}`);
    }
);

export default router;