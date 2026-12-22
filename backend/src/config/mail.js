const nodemailer = require("nodemailer");

let smtpTransporter = null;

const setTestTransporter = (transporter) => {
  smtpTransporter = transporter;
};

const resetTransporter = () => {
  smtpTransporter = null;
};

const getSmtpConfig = () => {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = parseInt(process.env.SMTP_PORT || "587", 10);
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  const user = process.env.SMTP_USER || "";
  const pass = process.env.SMTP_PASS || "";
  return { host, port, secure, user, pass };
};

const getSmtpTransporter = async () => {
  if (smtpTransporter) {
    return smtpTransporter;
  }

  const { host, port, secure, user, pass } = getSmtpConfig();

  smtpTransporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: user && pass ? { user, pass } : undefined,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000,
  });

  return smtpTransporter;
};

const verifySmtpConnection = async () => {
  try {
    const transporter = await getSmtpTransporter();
    await transporter.verify();
    console.log("[SMTP VERIFY] SMTP Server connection verified successfully.");
    return { success: true, message: "SMTP Transporter verified successfully" };
  } catch (error) {
    console.error(`[SMTP VERIFY ERROR] Verification failed: ${error.message}`);
    return { success: false, error: error.message };
  }
};

const validateEmailConfig = () => {
  const missing = [];
  if (!process.env.SMTP_HOST) missing.push("SMTP_HOST");
  if (!process.env.SMTP_USER) missing.push("SMTP_USER");
  if (!process.env.SMTP_PASS) missing.push("SMTP_PASS");

  const pass = process.env.SMTP_PASS;
  const isPlaceholderPass = !pass || pass === "your-google-app-password" || pass === "YOUR_GOOGLE_APP_PASSWORD";

  const port = parseInt(process.env.SMTP_PORT || "587", 10);
  if (isNaN(port) || port <= 0 || port > 65535) {
    console.error(`[EMAIL CONFIG ERROR] Invalid SMTP_PORT: ${process.env.SMTP_PORT}. Must be between 1 and 65535.`);
    return false;
  }

  if (missing.length > 0 || isPlaceholderPass) {
    console.error(
      "[EMAIL CONFIG ERROR] Invalid or placeholder SMTP configuration. SMTP_PASS is missing or set to placeholder. A valid App Password is required."
    );
    return false;
  }
  return true;
};

module.exports = {
  getSmtpTransporter,
  setTestTransporter,
  resetTransporter,
  verifySmtpConnection,
  validateEmailConfig,
};
