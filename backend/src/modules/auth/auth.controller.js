const crypto = require("crypto");
const User = require("../users/user.model");
const AccountSetupToken = require("./account-setup-token.model");
const PasswordResetToken = require("./password-reset-token.model");
const { comparePassword, hashPassword } = require("../../shared/utils/password");
const { generateToken } = require("../../shared/utils/jwt");
const { sendPasswordResetEmail, sendPasswordSetupEmail } = require("../../shared/services/email.service");
const {
  sendAndStoreOtp,
  verifyOtpCode,
  verify2FAOtp,
  resend2FAOtp,
  maskEmail,
  generateAccountSetupToken,
} = require("./auth.service");

// 1. Register User
const register = async (req, res) => {
  try {
    const { name, email, password, mobile, role } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
      $or: [{ email: normalizedEmail }, { username: normalizedEmail }],
      isDeleted: { $ne: true },
    });

    if (existingUser) {
      if (existingUser.emailVerified === false) {
        await sendAndStoreOtp(normalizedEmail, "EMAIL_VERIFICATION");
        return res.status(200).json({
          success: true,
          message: "Registration pending verification. A new OTP has been sent to your email.",
          requiresEmailVerification: true,
          email: normalizedEmail,
        });
      }
      return res.status(409).json({
        success: false,
        message: "User with this email already exists",
      });
    }

    const passwordHash = await hashPassword(password);
    const targetRole = "STUDENT";

    await User.create({
      name,
      email: normalizedEmail,
      username: normalizedEmail,
      passwordHash,
      role: targetRole,
      status: "PENDING_SETUP",
      emailVerified: false,
      mobile: mobile || undefined,
      isDeleted: false,
    });

    await sendAndStoreOtp(normalizedEmail, "EMAIL_VERIFICATION");

    return res.status(201).json({
      success: true,
      message: "Registration successful. Please verify your email with the OTP sent to your inbox.",
      requiresEmailVerification: true,
      email: normalizedEmail,
    });
  } catch (error) {
    console.error("Registration error:", error);
    return res.status(500).json({ success: false, message: error.message || "Registration failed" });
  }
};

// 2. Verify Email OTP
const verifyEmailOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, message: "Email address and OTP code are required" });
    }
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({
      $or: [{ email: normalizedEmail }, { pendingEmail: normalizedEmail }],
      isDeleted: { $ne: true },
    }).select("+passwordHash");
    if (!user) {
      return res.status(404).json({ success: false, message: "User account not found" });
    }

    if (user.email === normalizedEmail && user.emailVerified === true && !user.pendingEmail) {
      const needsPasswordSetup = user.status === "PENDING_SETUP" || !user.passwordHash;
      return res.status(200).json({
        success: true,
        alreadyVerified: true,
        requiresPasswordSetup: needsPasswordSetup,
        message: needsPasswordSetup
          ? "Email is already verified. Please check your email for the password setup link."
          : "Email is already verified. You can now login.",
      });
    }

    await verifyOtpCode(normalizedEmail, otp, "EMAIL_VERIFICATION");

    const isPendingEmailChange = user.pendingEmail === normalizedEmail;

    if (isPendingEmailChange) {
      user.email = normalizedEmail;
      user.pendingEmail = undefined;
      user.emailVerified = true;
      await user.save();

      return res.status(200).json({
        success: true,
        message: "New email address verified and updated successfully.",
        email: normalizedEmail,
      });
    }

    user.emailVerified = true;

    // Sanaviyya: Parent accounts never use passwords and transition directly to ACTIVE
    if (user.role === "PARENT") {
      user.status = "ACTIVE";
      await user.save();

      const ParentProfile = require("../parents/parent.model");
      await ParentProfile.findOneAndUpdate(
        { userId: user._id },
        { $set: { status: "ACTIVE" } }
      );

      return res.status(200).json({
        success: true,
        requiresPasswordSetup: false,
        message: "Parent email verified successfully. You can now login with OTP.",
        email: normalizedEmail,
      });
    }

    // Check if account onboarding requires password setup
    const needsPasswordSetup = user.status === "PENDING_SETUP" || !user.passwordHash;
    const isDeactivatedFaculty = ["FACULTY", "HOD", "PRINCIPAL"].includes(user.role) && ["INACTIVE", "SUSPENDED"].includes(user.status);

    if (needsPasswordSetup) {
      if (!isDeactivatedFaculty) user.status = "PENDING_SETUP";
      await user.save();

      // Generate secure single-use 24h AccountSetupToken and dispatch email
      const { rawToken } = await generateAccountSetupToken(user._id);
      await sendPasswordSetupEmail(user.email, user.name, rawToken);

      return res.status(200).json({
        success: true,
        requiresPasswordSetup: true,
        message: "Email verified successfully! A secure password setup link has been sent to your email address.",
        email: normalizedEmail,
      });
    }

    // Direct registration with pre-existing password hash
    if (!isDeactivatedFaculty) user.status = "ACTIVE";
    await user.save();

    if (user.role === "STUDENT") {
      try {
        const { ensureStudentProfileForUser } = require("../students/student.service");
        await ensureStudentProfileForUser(user._id);
      } catch (e) {
        console.error("Auto-provision profile warning:", e.message);
      }
    }

    return res.status(200).json({
      success: true,
      requiresPasswordSetup: false,
      message: "Email verified successfully. You can now login.",
      email: normalizedEmail,
    });
  } catch (error) {
    console.error("Verify Email OTP Error:", error);
    return res.status(400).json({ success: false, message: error.message || "OTP verification failed" });
  }
};

// 3. Resend Email OTP
const resendEmailOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: "Email address is required" });
    }
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({
      $or: [{ email: normalizedEmail }, { pendingEmail: normalizedEmail }],
      isDeleted: { $ne: true },
    });
    if (!user || (user.email === normalizedEmail && user.emailVerified === true && !user.pendingEmail)) {
      return res.status(200).json({
        success: true,
        alreadyVerified: user?.emailVerified === true && !user?.pendingEmail,
        message: "If an unverified account exists, a new verification OTP has been sent.",
      });
    }

    await sendAndStoreOtp(normalizedEmail, "EMAIL_VERIFICATION", {
      userId: user._id,
      role: user.role,
    });

    return res.status(200).json({
      success: true,
      message: "A new email verification OTP has been sent.",
    });
  } catch (error) {
    console.error("Resend Email OTP Error:", error);
    const statusCode = error.message && error.message.includes("wait 30 seconds") ? 429 : 400;
    return res.status(statusCode).json({ success: false, message: error.message || "Failed to resend OTP" });
  }
};

// 4. Login
const login = async (req, res) => {
  try {
    const { username, email, password, requires2FA } = req.body;
    const identifier = (email || username || "").toLowerCase().trim();

    if (!identifier || !password) {
      return res.status(400).json({ success: false, message: "Email/username and password are required" });
    }

    const user = await User.findOne({
      $or: [{ username: identifier }, { email: identifier }],
    }).select("+passwordHash");

    if (!user || user.isDeleted === true) {
      console.log(`[AUTH-DIAGNOSTIC] User lookup failed for identifier. Found: ${Boolean(user)}, isDeleted: ${user?.isDeleted}`);
      return res.status(401).json({ success: false, message: "Invalid username or password" });
    }

    if (user.role === "PARENT") {
      return res.status(403).json({
        success: false,
        message: "Parent accounts use OTP-based authentication. Password login is not allowed for parents.",
      });
    }

    if (!user.passwordHash) {
      console.log(`[AUTH-DIAGNOSTIC] User found (${user.role}), but passwordHash field is missing/empty.`);
      return res.status(403).json({ success: false, message: "Account setup is not completed" });
    }

    const isPasswordValid = await comparePassword(password, user.passwordHash);
    console.log(`[AUTH-DIAGNOSTIC] User found (${user.role}, status: ${user.status}, verified: ${user.emailVerified}). Password match: ${isPasswordValid}`);

    if (!isPasswordValid) {
      return res.status(401).json({ success: false, message: "Invalid username or password" });
    }

    if (user.role !== "ADMIN" && user.emailVerified === false) {
      return res.status(403).json({
        success: false,
        requiresEmailVerification: true,
        message: "Please verify your email before logging in.",
        email: user.email,
      });
    }

    if (user.status !== "ACTIVE" || user.isDeleted === true) {
      return res.status(403).json({ success: false, message: "Account is not active" });
    }

    if (["FACULTY", "HOD", "PRINCIPAL"].includes(user.role)) {
      const FacultyProfile = require("../faculty/faculty.model");
      const facultyProfile = await FacultyProfile.findOne({ userId: user._id })
        .select("status isDeleted")
        .lean();
      if (facultyProfile && (facultyProfile.isDeleted === true || facultyProfile.status === "INACTIVE")) {
        return res.status(403).json({ success: false, message: "Account is not active" });
      }
    }

    // Server-side authoritative 2FA decision:
    // ADMIN role logs in directly with username/password without 2FA or email OTP.
    // Privileged institutional roles (PRINCIPAL, HOD) enforce 2FA unconditionally;
    // other accounts respect twoFactorEnabled or explicit request.
    const isPrivileged2FARole = ["PRINCIPAL", "HOD"].includes(user.role);
    const shouldRequire2FA =
      user.role !== "ADMIN" &&
      (isPrivileged2FARole || user.twoFactorEnabled === true || requires2FA === true);

    if (shouldRequire2FA) {
      // Determine recipient email: user.email -> pendingEmail
      const recipientEmail = user.email || user.pendingEmail;

      if (!recipientEmail) {
        return res.status(403).json({
          success: false,
          message: "Two-factor authentication is required for your role, but no email address is linked to this account.",
        });
      }

      const otpResult = await sendAndStoreOtp(recipientEmail, "LOGIN_2FA", { userId: user._id });
      return res.status(200).json({
        success: true,
        requires2FA: true,
        verificationId: otpResult.verificationId,
        email: maskEmail(recipientEmail),
        message: "Credentials verified. A 6-digit 2FA verification code has been sent to your email.",
      });
    }

    // For ADMIN accounts without an explicit email in DB, fallback to environment-configured email if present
    const configuredAdminEmail = process.env.ADMIN_EMAIL ? process.env.ADMIN_EMAIL.toLowerCase().trim() : "";
    if (user.role === "ADMIN" && !user.email && (configuredAdminEmail || process.env.SMTP_USER)) {
      user.email = configuredAdminEmail || process.env.SMTP_USER;
      user.emailVerified = true;
      await user.save().catch((err) => console.error("Non-fatal error updating admin email:", err.message));
    }

    const token = generateToken({
      userId: user._id.toString(),
      role: user.role,
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        role: user.role,
        status: user.status,
        mobile: user.mobile,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ success: false, message: error.message || "Login failed" });
  }
};

// 5. Verify 2FA OTP
const verifyOtp = async (req, res) => {
  try {
    const { verificationId, otp, identifier, purpose } = req.body;

    if (verificationId) {
      const result = await verify2FAOtp(verificationId, otp);

      const user = await User.findById(result.userId);
      if (!user || user.isDeleted === true) {
        return res.status(404).json({ success: false, message: "User account not found" });
      }

      if (user.status !== "ACTIVE") {
        return res.status(403).json({ success: false, message: "Account is not active" });
      }

      const token = generateToken({
        userId: user._id.toString(),
        role: user.role,
      });

      return res.status(200).json({
        success: true,
        message: "2FA authentication successful",
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          username: user.username,
          role: user.role,
          status: user.status,
          mobile: user.mobile,
        },
      });
    }

    if (identifier && purpose) {
      const result = await verifyOtpCode(identifier, otp, purpose);
      return res.status(200).json({ success: true, message: result.message });
    }

    return res.status(400).json({ success: false, message: "Verification ID and OTP code are required" });
  } catch (error) {
    console.error("Verify OTP error:", error);
    return res.status(400).json({ success: false, message: error.message || "OTP verification failed" });
  }
};

// 6. Resend 2FA OTP
const resendOtp = async (req, res) => {
  try {
    const { verificationId, identifier, purpose } = req.body;

    if (verificationId) {
      const result = await resend2FAOtp(verificationId);
      return res.status(200).json({
        success: true,
        message: result.message,
        verificationId: result.verificationId,
        email: result.email,
      });
    }

    if (identifier && purpose) {
      const result = await sendAndStoreOtp(identifier, purpose);
      return res.status(200).json({ success: true, message: result.message });
    }

    return res.status(400).json({ success: false, message: "Verification ID is required to resend OTP" });
  } catch (error) {
    console.error("Resend OTP error:", error);
    return res.status(400).json({ success: false, message: error.message || "Failed to resend OTP" });
  }
};

// 7. Verify Account Setup Token
const verifyAccountSetupToken = async (req, res) => {
  try {
    const { token } = req.params;
    if (!token) {
      return res.status(400).json({ success: false, message: "Token is required" });
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const setupTokenDoc = await AccountSetupToken.findOne({ tokenHash });

    if (!setupTokenDoc) {
      return res.status(400).json({ success: false, message: "Invalid account setup token" });
    }

    if (setupTokenDoc.usedAt) {
      return res.status(400).json({ success: false, message: "Account setup token has already been used" });
    }

    if (setupTokenDoc.expiresAt && setupTokenDoc.expiresAt < new Date()) {
      return res.status(400).json({ success: false, message: "Account setup token has expired" });
    }

    const user = await User.findOne({ _id: setupTokenDoc.userId, isDeleted: { $ne: true } });
    if (!user) {
      return res.status(404).json({ success: false, message: "Associated user account not found" });
    }

    return res.status(200).json({
      success: true,
      valid: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        role: user.role,
        status: user.status,
      },
    });
  } catch (error) {
    console.error("Verify setup token error:", error);
    return res.status(500).json({ success: false, message: "Failed to verify setup token" });
  }
};

// 8. Account Setup / Set Password
const accountSetup = async (req, res) => {
  try {
    const { token, username, password, confirmPassword } = req.body;
    if (!token || !password) {
      return res.status(400).json({ success: false, message: "Token and password are required" });
    }

    if (confirmPassword && password !== confirmPassword) {
      return res.status(400).json({ success: false, message: "Passwords do not match" });
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const setupTokenDoc = await AccountSetupToken.findOne({ tokenHash });

    if (!setupTokenDoc) {
      return res.status(400).json({ success: false, message: "Invalid account setup token" });
    }

    if (setupTokenDoc.usedAt) {
      return res.status(400).json({ success: false, message: "Account setup token has already been used" });
    }

    if (setupTokenDoc.expiresAt && setupTokenDoc.expiresAt < new Date()) {
      return res.status(400).json({ success: false, message: "Account setup token has expired" });
    }

    const user = await User.findOne({ _id: setupTokenDoc.userId, isDeleted: { $ne: true } });
    if (!user) {
      return res.status(404).json({ success: false, message: "User account not found" });
    }

    if (user.role === "PARENT") {
      return res.status(400).json({
        success: false,
        message: "Parent accounts use OTP-based authentication and do not use passwords.",
      });
    }

    const isDeactivatedFaculty = ["FACULTY", "HOD", "PRINCIPAL"].includes(user.role) && ["INACTIVE", "SUSPENDED"].includes(user.status);

    if (username && username.trim().toLowerCase() !== user.username) {
      const normalizedUsername = username.trim().toLowerCase();
      const existingUser = await User.findOne({ username: normalizedUsername, isDeleted: { $ne: true } });
      if (existingUser && existingUser._id.toString() !== user._id.toString()) {
        return res.status(400).json({ success: false, message: "Username is already taken" });
      }
      user.username = normalizedUsername;
    }

    user.passwordHash = await hashPassword(password);
    if (!isDeactivatedFaculty) user.status = "ACTIVE";
    user.emailVerified = true;
    await user.save();

    setupTokenDoc.usedAt = new Date();
    await setupTokenDoc.save();

    // Auto-provision FacultyProfile if user.role === "FACULTY"
    if (user.role === "FACULTY") {
      const { ensureFacultyProfileForUser } = require("../faculty/faculty.service");
      await ensureFacultyProfileForUser(user._id);
    }

    return res.status(200).json({ success: true, message: "Account setup successful. You can now login." });
  } catch (error) {
    console.error("Account setup error:", error);
    return res.status(500).json({ success: false, message: "Failed to set up account" });
  }
};

const setPassword = accountSetup;

// 9. Forgot Password
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail, isDeleted: { $ne: true } });
    if (!user) {
      return res.status(200).json({
        success: true,
        message: "If an account with that email exists, a password reset link has been sent.",
      });
    }

    if (user.role === "PARENT") {
      return res.status(400).json({
        success: false,
        message: "Parent accounts use OTP-based authentication and do not use passwords.",
      });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

    await PasswordResetToken.create({
      userId: user._id,
      tokenHash,
      expiresAt,
    });

    await sendPasswordResetEmail(normalizedEmail, rawToken);

    return res.status(200).json({
      success: true,
      message: "If an account with that email exists, a password reset link has been sent.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return res.status(500).json({ success: false, message: "Forgot password request failed" });
  }
};

// 10. Reset Password
const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const resetTokenDoc = await PasswordResetToken.findOne({ tokenHash });

    if (!resetTokenDoc || resetTokenDoc.usedAt || resetTokenDoc.expiresAt < new Date()) {
      return res.status(400).json({ success: false, message: "Invalid or expired password reset link" });
    }

    const user = await User.findOne({ _id: resetTokenDoc.userId, isDeleted: { $ne: true } });
    if (!user) {
      return res.status(404).json({ success: false, message: "User account not found" });
    }

    if (user.role === "PARENT") {
      return res.status(400).json({
        success: false,
        message: "Parent accounts use OTP-based authentication and do not use passwords.",
      });
    }

    user.passwordHash = await hashPassword(password);
    await user.save();

    resetTokenDoc.usedAt = new Date();
    await resetTokenDoc.save();

    return res.status(200).json({ success: true, message: "Password reset successful. You can now login." });
  } catch (error) {
    console.error("Reset password error:", error);
    return res.status(500).json({ success: false, message: "Reset password failed" });
  }
};

// 11. Send Generic OTP
const sendOtp = async (req, res) => {
  try {
    const { identifier, purpose } = req.body;
    const result = await sendAndStoreOtp(identifier, purpose);
    return res.status(200).json({ success: true, message: result.message });
  } catch (error) {
    console.error("Send OTP error:", error);
    return res.status(400).json({ success: false, message: error.message || "Failed to send OTP" });
  }
};

// 12. Resend Account Setup Link
const resendAccountSetupLink = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: "Email address is required" });
    }
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({
      email: normalizedEmail,
      isDeleted: { $ne: true },
    }).select("+passwordHash");

    if (!user) {
      return res.status(200).json({
        success: true,
        message: "If an account pending setup exists with this email, a setup link has been sent.",
      });
    }

    if (user.emailVerified === false) {
      return res.status(400).json({
        success: false,
        requiresEmailVerification: true,
        message: "Please verify your email address first before setting up your password.",
      });
    }

    if (user.status === "ACTIVE" && user.passwordHash) {
      return res.status(200).json({
        success: true,
        message: "Account is already active. You can log in directly or use forgot password if you forgot your credentials.",
      });
    }

    // Rate-limit check: Don't allow resending more than once every 60 seconds
    const existingToken = await AccountSetupToken.findOne({
      userId: user._id,
      usedAt: null,
    }).sort({ createdAt: -1 });

    if (existingToken && existingToken.createdAt) {
      const timeSinceLast = Date.now() - new Date(existingToken.createdAt).getTime();
      if (timeSinceLast < 60 * 1000) {
        const remainingSeconds = Math.ceil((60 * 1000 - timeSinceLast) / 1000);
        return res.status(429).json({
          success: false,
          message: `Please wait ${remainingSeconds} seconds before requesting another setup link.`,
        });
      }
    }

    const { rawToken } = await generateAccountSetupToken(user._id);
    await sendPasswordSetupEmail(user.email, user.name, rawToken);

    return res.status(200).json({
      success: true,
      message: "A new password setup link has been sent to your email address.",
    });
  } catch (error) {
    console.error("Resend setup link error:", error);
    return res.status(500).json({ success: false, message: "Failed to resend password setup link" });
  }
};

// 13. Parent OTP Authentication - Request Login OTP
const parentRequestLoginOtp = async (req, res) => {
  try {
    const { email, purpose } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: "Email address is required" });
    }
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({
      email: normalizedEmail,
      role: "PARENT",
      isDeleted: { $ne: true },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No registered parent account found with this email",
      });
    }

    // Support dedicated EMAIL_VERIFICATION purpose for parent onboarding
    if (purpose && purpose.toUpperCase() === "EMAIL_VERIFICATION") {
      if (user.emailVerified === true && user.status === "ACTIVE") {
        return res.status(200).json({
          success: true,
          alreadyVerified: true,
          message: "Parent email is already verified. You can login directly.",
        });
      }

      const otpResult = await sendAndStoreOtp(normalizedEmail, "EMAIL_VERIFICATION", {
        userId: user._id,
        role: "PARENT",
      });

      return res.status(200).json({
        success: true,
        message: "Verification OTP sent to your parent email address.",
        email: otpResult.maskedEmail,
        verificationId: otpResult.verificationId,
        expiresAt: otpResult.expiresAt,
      });
    }

    if (user.emailVerified === false) {
      return res.status(403).json({
        success: false,
        requiresEmailVerification: true,
        message: "Parent email is not verified. Please verify your email first.",
        email: normalizedEmail,
      });
    }

    if (user.status === "SUSPENDED") {
      return res.status(403).json({
        success: false,
        message: "Parent account has been suspended. Please contact the institution.",
      });
    }

    if (user.status !== "ACTIVE" && user.status !== "EMAIL_VERIFIED") {
      return res.status(403).json({
        success: false,
        message: "Parent account is not active. Please contact the institution.",
      });
    }

    const ParentProfile = require("../parents/parent.model");
    const parentProfile = await ParentProfile.findOne({
      userId: user._id,
      isDeleted: { $ne: true },
    });

    if (!parentProfile || parentProfile.status === "INACTIVE") {
      return res.status(403).json({
        success: false,
        message: "Parent profile is inactive. Please contact the institution.",
      });
    }

    const otpResult = await sendAndStoreOtp(normalizedEmail, "PARENT_LOGIN", {
      userId: user._id,
    });

    return res.status(200).json({
      success: true,
      message: "Login OTP sent to your registered email address.",
      email: otpResult.maskedEmail,
      verificationId: otpResult.verificationId,
      expiresAt: otpResult.expiresAt,
    });
  } catch (error) {
    console.error("Parent Request Login OTP Error:", error);
    const statusCode = error.message && error.message.includes("wait 30 seconds") ? 429 : 400;
    return res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to generate parent login OTP",
    });
  }
};

// 14. Parent OTP Authentication - Verify Login OTP
const parentVerifyLoginOtp = async (req, res) => {
  try {
    const { email, otp, purpose } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, message: "Email and OTP are required" });
    }
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({
      email: normalizedEmail,
      role: "PARENT",
      isDeleted: { $ne: true },
    });

    if (!user) {
      return res.status(404).json({ success: false, message: "Parent account not found" });
    }

    // Support dedicated EMAIL_VERIFICATION purpose for parent onboarding
    if (purpose && purpose.toUpperCase() === "EMAIL_VERIFICATION") {
      if (user.emailVerified === true && user.status === "ACTIVE") {
        return res.status(200).json({
          success: true,
          alreadyVerified: true,
          message: "Parent email is already verified. You can now login.",
          email: normalizedEmail,
        });
      }

      await verifyOtpCode(normalizedEmail, otp, "EMAIL_VERIFICATION");

      user.emailVerified = true;
      user.status = "ACTIVE";
      await user.save();

      const ParentProfile = require("../parents/parent.model");
      await ParentProfile.findOneAndUpdate(
        { userId: user._id },
        { $set: { status: "ACTIVE" } }
      );

      return res.status(200).json({
        success: true,
        requiresPasswordSetup: false,
        message: "Parent email verified successfully. You can now login with OTP.",
        email: normalizedEmail,
      });
    }

    if (user.emailVerified === false) {
      return res.status(403).json({
        success: false,
        message: "Parent email is not verified. Please verify your email first.",
      });
    }

    if (user.status === "SUSPENDED") {
      return res.status(403).json({
        success: false,
        message: "Parent account has been suspended.",
      });
    }

    if (user.status !== "ACTIVE" && user.status !== "EMAIL_VERIFIED") {
      return res.status(403).json({
        success: false,
        message: "Parent account is not active.",
      });
    }

    const ParentProfile = require("../parents/parent.model");
    const parentProfile = await ParentProfile.findOne({
      userId: user._id,
      isDeleted: { $ne: true },
    }).populate("studentIds", "nameEnglish registrationNumber classId");

    if (!parentProfile || parentProfile.status === "INACTIVE") {
      return res.status(403).json({
        success: false,
        message: "Parent profile is inactive.",
      });
    }

    await verifyOtpCode(normalizedEmail, otp, "PARENT_LOGIN");

    const token = generateToken({
      userId: user._id.toString(),
      role: user.role,
    });

    return res.status(200).json({
      success: true,
      message: "Parent login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        mobile: user.mobile,
      },
      parentProfile: {
        id: parentProfile._id,
        name: parentProfile.name,
        relationType: parentProfile.relationType,
        contactNumber: parentProfile.contactNumber,
        students: parentProfile.studentIds || [],
      },
    });
  } catch (error) {
    console.error("Parent Verify Login OTP Error:", error);
    return res.status(400).json({
      success: false,
      message: error.message || "Invalid or expired OTP",
    });
  }
};

module.exports = {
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
  sendOtp,
  parentRequestLoginOtp,
  parentVerifyLoginOtp,
};
