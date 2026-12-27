import authService from "../services/auth.service.js";

const getRefreshToken = (req) => req.body?.refreshToken || req.cookies?.refreshToken;

export const getCookieOptions = () => {
    const isProduction = process.env.NODE_ENV === "production";

    return {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        maxAge: 30 * 24 * 60 * 60 * 1000,
    };
};

export const sendAuthResponse = (res, statusCode, payload) => {
    if (payload?.refreshToken) {
        res.cookie("refreshToken", payload.refreshToken, getCookieOptions());
    }

    return res.status(statusCode).json({
        success: true,
        ...payload,
    });
};

export const register = async (req, res, next) => {
    try {
        const result = await authService.register(req.body);

        return sendAuthResponse(res, 201, result);
    } catch (error) {
        next(error);
    }
};

export const login = async (req, res, next) => {
    try {
        const result = await authService.login(req.body);

        return sendAuthResponse(res, 200, result);
    } catch (error) {
        next(error);
    }
};

export const logout = async (req, res, next) => {
    try {
        const refreshToken = getRefreshToken(req);
        const result = await authService.logout(refreshToken);

        res.clearCookie("refreshToken", getCookieOptions());

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        next(error);
    }
};

export const refreshToken = async (req, res, next) => {
    try {
        const token = getRefreshToken(req);
        const result = await authService.refreshToken(token);

        return sendAuthResponse(res, 200, result);
    } catch (error) {
        next(error);
    }
};

export const verifyEmail = async (req, res, next) => {
    try {
        const { email, otp } = req.body;
        const result = await authService.verifyEmail(email, otp);

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        next(error);
    }
};

export const resendOTP = async (req, res, next) => {
    try {
        const { email } = req.body;
        const result = await authService.resendOTP(email);

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        next(error);
    }
};

export const forgotPassword = async (req, res, next) => {
    try {
        const { email } = req.body;
        const result = await authService.forgotPassword(email);

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        next(error);
    }
};

export const resetPassword = async (req, res, next) => {
    try {
        const result = await authService.resetPassword(req.body);

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        next(error);
    }
};

const sanitizeUser = (user) => {
  if (!user) {
    return null;
  }
  const sanitizedUser =
    typeof user.toObject === "function" ? user.toObject() : { ...user };
  delete sanitizedUser.password;
  return sanitizedUser;
};

export const getMe = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      user: sanitizeUser(req.user),
    });
  } catch (error) {
    next(error);
  }
};

