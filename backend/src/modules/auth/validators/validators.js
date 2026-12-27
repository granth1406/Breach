import { body } from "express-validator";

export const registerValidator = [
    body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required"),

    body("email")
    .isEmail()
    .notEmpty()
    .withMessage("Valid Email Required"),

    body("password")
    .trim()
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters"),
];


export const loginValidator = [
    body("email")
    .isEmail()
    .normalizeEmail(),

    body("password")
    .notEmpty(),

    body("otp")
    .optional({ checkFalsy: true })
    .isLength({ min: 6, max: 6 })
    .withMessage("OTP must be 6 digits"),
];

export const verifyEmailValidator = [
    body("email").isEmail().normalizeEmail(),
    body("otp").notEmpty().isLength({ min: 6, max: 6 }),
];

export const resendOTPValidator = [
    body("email").isEmail().normalizeEmail(),
];

export const forgotPasswordValidator = [
    body("email").isEmail().normalizeEmail(),
];

export const resetPasswordValidator = [
    body("email").isEmail().normalizeEmail(),
    body("otp").notEmpty().isLength({ min: 6, max: 6 }),
    body("newPassword").trim().isLength({ min: 8 }),
];



