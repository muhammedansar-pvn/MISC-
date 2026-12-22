const express = require("express");
const {
  register,
  verifyEmailOtp,
  resendEmailOtp,
  login,
  verifyOtp,
  resendOtp,
  setPassword,
  accountSetup,
  verifyAccountSetupToken,
  resendAccountSetupLink,
  forgotPassword,
  resetPassword,
  logoutAllSessions,
  parentRequestLoginOtp,
  parentVerifyLoginOtp,
} = require("./auth.controller");

const {
  validateRegister,
  validateResendEmailOtp,
  validateLogin,
  validateForgotPassword,
  validateResetPassword,
  validateVerifyOtp,
  validateResendOtp,
  validateAccountSetup,
  validateEmailOtp,
  validateEmailOnly,
} = require("./auth.validator");
const { requireAuth } = require("../../middleware/auth.middleware");

const { createRateLimiter, accountSetupLimiter } = require("../../middleware/rate-limit.middleware");

const router = express.Router();

const registerLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many registration attempts. Please try again after 15 minutes.",
});

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: "Too many login attempts. Please try again after 15 minutes.",
});

const otpLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: "Too many OTP requests. Please wait before trying again.",
});

const passwordResetLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: "Too many password reset attempts. Please try again later.",
});

router.post("/register", (req, res) => {
  return res.status(403).json({
    success: false,
    message:
      "Public registration is disabled. Please contact your administrator.",
  });
});

router.post("/verify-email-otp", otpLimiter, validateEmailOtp, verifyEmailOtp);
router.post("/resend-email-otp", otpLimiter, validateResendEmailOtp, resendEmailOtp);

// 2-Step Verification (2FA) Routes
router.post("/login", loginLimiter, validateLogin, login);
router.post("/verify-otp", otpLimiter, validateVerifyOtp, verifyOtp);
router.post("/resend-otp", otpLimiter, validateResendOtp, resendOtp);

// Password Reset & Account Setup Routes
router.get("/account-setup/:token", accountSetupLimiter, verifyAccountSetupToken);
router.post("/account-setup", accountSetupLimiter, validateAccountSetup, accountSetup);
router.post("/resend-setup-link", otpLimiter, validateEmailOnly, resendAccountSetupLink);
router.post("/set-password", accountSetupLimiter, validateAccountSetup, setPassword);
router.post("/forgot-password", passwordResetLimiter, validateForgotPassword, forgotPassword);
router.post("/reset-password", passwordResetLimiter, validateResetPassword, resetPassword);
router.post("/logout-all", requireAuth, logoutAllSessions);

// Sanaviyya: Dedicated Parent OTP Authentication Routes
router.post("/parent/request-otp", otpLimiter, validateEmailOnly, parentRequestLoginOtp);
router.post("/parent/verify-otp", otpLimiter, validateEmailOtp, parentVerifyLoginOtp);

module.exports = router;
