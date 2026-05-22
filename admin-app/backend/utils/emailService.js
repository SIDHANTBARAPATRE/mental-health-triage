const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE || "gmail",
  auth: {
    user: process.env.EMAIL_FROM,
    pass: process.env.EMAIL_PASS,
  },
});

/**
 * Sends login credentials to a single user.
 * @param {{ name: string, email: string, operatorId: string, password: string, role: string }} credential
 */
const sendCredentialEmail = async ({ name, email, operatorId, password, role }) => {
  const roleLabel = { cadet: "Cadet", army_men: "Army Men", ptsd_victim: "PTSD Victim" }[role] || role;
  const displayName = name || operatorId;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <style>
        body { margin: 0; padding: 0; background: #080c16; font-family: system-ui, -apple-system, sans-serif; }
        .wrapper { max-width: 520px; margin: 40px auto; background: #0c1425; border: 1px solid #1a2942; border-radius: 14px; overflow: hidden; }
        .header { background: linear-gradient(135deg, #0c1e35 0%, #0c1425 100%); border-bottom: 1px solid #1a2942; padding: 28px 32px; display: flex; align-items: center; gap: 12px; }
        .logo-text { color: #e2e8f0; font-size: 20px; font-weight: 700; letter-spacing: 4px; font-style: italic; }
        .logo-accent { color: #4a7ba7; }
        .body { padding: 32px; }
        .greeting { color: #e2e8f0; font-size: 15px; margin: 0 0 8px 0; font-weight: 600; }
        .sub { color: #9ca3af; font-size: 13px; line-height: 1.7; margin: 0 0 28px 0; }
        .creds-box { background: #141b2d; border: 1px solid #1a2942; border-radius: 10px; overflow: hidden; margin-bottom: 24px; }
        .creds-header { background: #4a7ba722; border-bottom: 1px solid #4a7ba733; padding: 10px 16px; }
        .creds-header span { color: #4a7ba7; font-size: 10px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; }
        .cred-row { display: flex; align-items: center; justify-content: space-between; padding: 13px 16px; border-bottom: 1px solid #1a2942; }
        .cred-row:last-child { border-bottom: none; }
        .cred-label { color: #9ca3af; font-size: 12px; font-weight: 600; letter-spacing: 1px; text-transform: uppercase; }
        .cred-value { color: #e2e8f0; font-size: 13px; font-family: monospace; font-weight: 700; }
        .cred-value.accent { color: #4a7ba7; }
        .cred-value.gold { color: #fbbf24; }
        .role-badge { display: inline-block; padding: 3px 10px; border-radius: 5px; font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; }
        .warning { background: #d9770614; border: 1px solid #d9770633; border-radius: 8px; padding: 14px 16px; margin-bottom: 24px; display: flex; gap: 10px; align-items: flex-start; }
        .warning-icon { color: #d97706; font-size: 16px; flex-shrink: 0; margin-top: 1px; }
        .warning p { color: #d97706; font-size: 12px; line-height: 1.6; margin: 0; }
        .footer { padding: 20px 32px; border-top: 1px solid #1a2942; }
        .footer p { color: #4b5563; font-size: 11px; line-height: 1.7; margin: 0; }
      </style>
    </head>
    <body>
      <div class="wrapper">
        <div class="header">
          <span class="logo-text"><span class="logo-accent">NEURO</span> Z</span>
        </div>
        <div class="body">
          <p class="greeting">Hello, ${displayName}</p>
          <p class="sub">Your account has been created on the NEURO Z platform. Use the credentials below to log in.</p>

          <div class="creds-box">
            <div class="creds-header"><span>Login Credentials</span></div>
            <div class="cred-row">
              <span class="cred-label">Operator ID</span>
              <span class="cred-value accent">${operatorId}</span>
            </div>
            <div class="cred-row">
              <span class="cred-label">Password</span>
              <span class="cred-value gold">${password}</span>
            </div>
            <div class="cred-row">
              <span class="cred-label">Role</span>
              <span class="cred-value">${roleLabel}</span>
            </div>
            <div class="cred-row">
              <span class="cred-label">Email</span>
              <span class="cred-value">${email}</span>
            </div>
          </div>

          <div class="warning">
            <span class="warning-icon">⚠</span>
            <p>Keep your credentials confidential. Do not share your Operator ID or password with anyone. You may be asked to change your password upon first login.</p>
          </div>
        </div>
        <div class="footer">
          <p>This is an automated message from NEURO Z. If you did not expect this email, please contact your administrator immediately.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  await transporter.sendMail({
    from: `"NEURO Z" <${process.env.EMAIL_FROM}>`,
    to: email,
    subject: `Your NEURO Z Login Credentials — ${operatorId}`,
    html,
  });
};

module.exports = { sendCredentialEmail };