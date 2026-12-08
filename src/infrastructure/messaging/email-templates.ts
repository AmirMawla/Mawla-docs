import type { ShareRole } from "@/domain/types";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getAppBaseUrl(): string {
  return (
    process.env.FRONTEND_URL?.trim() ||
    process.env.NEXTAUTH_URL?.trim() ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
}

export function getWelcomeTemplate(name: string): string {
  const safeName = escapeHtml(name || "there");
  const loginUrl = `${getAppBaseUrl()}/login`;

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Welcome to Ajaia Docs</title>
      <style>
        body {
          font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          background-color: #0b1329;
          color: #f8fafc;
          margin: 0;
          padding: 0;
        }
        .container {
          max-width: 600px;
          margin: 40px auto;
          background: #111b36;
          border-radius: 12px;
          border: 1px solid #1e293b;
          overflow: hidden;
          box-shadow: 0 10px 30px rgba(0,0,0,0.5);
        }
        .header {
          background: linear-gradient(135deg, #1e1b4b, #312e81);
          padding: 30px 20px;
          text-align: center;
          border-bottom: 1px solid #312e81;
        }
        .logo-circle {
          display: inline-block;
          width: 50px;
          height: 50px;
          line-height: 50px;
          background: #6366f1;
          color: #ffffff;
          font-size: 24px;
          font-weight: 800;
          border-radius: 12px;
          margin-bottom: 15px;
        }
        .header h1 {
          margin: 0;
          color: #ffffff;
          font-size: 24px;
          font-weight: 700;
          letter-spacing: 0.5px;
        }
        .content {
          padding: 40px 30px;
          line-height: 1.6;
          color: #cbd5e1;
        }
        .content h2 {
          color: #ffffff;
          font-size: 20px;
          margin-top: 0;
        }
        .highlight {
          color: #818cf8;
          font-weight: 600;
        }
        .btn-wrapper {
          text-align: center;
          margin: 30px 0;
        }
        .btn {
          display: inline-block;
          background: #6366f1;
          color: #ffffff !important;
          text-decoration: none;
          padding: 12px 28px;
          font-weight: 600;
          border-radius: 8px;
          box-shadow: 0 4px 12px rgba(99, 102, 241, 0.3);
        }
        .footer {
          background-color: #0b1120;
          padding: 20px;
          text-align: center;
          font-size: 12px;
          color: #64748b;
          border-top: 1px solid #1e293b;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo-circle">A</div>
          <h1>AJAIA DOCS</h1>
        </div>
        <div class="content">
          <h2>Welcome aboard, <span class="highlight">${safeName}</span>!</h2>
          <p>We are thrilled to welcome you to <strong>Ajaia Docs</strong>, your collaborative rich-text workspace.</p>
          <p>Ajaia Docs keeps teams aligned with role-based sharing, live presence, version history, and seamless Markdown/PDF export.</p>
          <p>Here are your next steps to get started:</p>
          <ul>
            <li>Create a new document or import an existing <code>.md</code> / <code>.txt</code> file</li>
            <li>Invite teammates as Editors or Viewers</li>
            <li>Save version snapshots and collaborate via document comments</li>
          </ul>
          <div class="btn-wrapper">
            <a href="${loginUrl}" class="btn">Open Ajaia Docs</a>
          </div>
          <p>Happy writing,<br>The Ajaia Docs Team</p>
        </div>
        <div class="footer">
          <p>&copy; 2026 Ajaia Docs. Collaborative Document Workspace.</p>
          <p>You received this email because you created an account on Ajaia Docs.</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

export function getResetPasswordTemplate(resetLink: string): string {
  const safeResetLink = escapeHtml(resetLink);

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Reset Your Password - Ajaia Docs</title>
      <style>
        body {
          font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          background-color: #0b1329;
          color: #f8fafc;
          margin: 0;
          padding: 0;
        }
        .container {
          max-width: 600px;
          margin: 40px auto;
          background: #111b36;
          border-radius: 12px;
          border: 1px solid #1e293b;
          overflow: hidden;
          box-shadow: 0 10px 30px rgba(0,0,0,0.5);
        }
        .header {
          background: linear-gradient(135deg, #1e1b4b, #312e81);
          padding: 30px 20px;
          text-align: center;
          border-bottom: 1px solid #312e81;
        }
        .logo-circle {
          display: inline-block;
          width: 50px;
          height: 50px;
          line-height: 50px;
          background: #6366f1;
          color: #ffffff;
          font-size: 24px;
          font-weight: 800;
          border-radius: 12px;
          margin-bottom: 15px;
        }
        .header h1 {
          margin: 0;
          color: #ffffff;
          font-size: 24px;
          font-weight: 700;
          letter-spacing: 0.5px;
        }
        .content {
          padding: 40px 30px;
          line-height: 1.6;
          color: #cbd5e1;
        }
        .content h2 {
          color: #ffffff;
          font-size: 20px;
          margin-top: 0;
        }
        .warning-box {
          background-color: rgba(245, 158, 11, 0.1);
          border-left: 4px solid #f59e0b;
          padding: 15px;
          border-radius: 4px;
          margin: 20px 0;
          color: #f59e0b;
          font-size: 14px;
        }
        .btn-wrapper {
          text-align: center;
          margin: 30px 0;
        }
        .btn {
          display: inline-block;
          background: #f59e0b;
          color: #0b1329 !important;
          text-decoration: none;
          padding: 12px 28px;
          font-weight: 700;
          border-radius: 8px;
          box-shadow: 0 4px 12px rgba(245, 158, 11, 0.3);
        }
        .fallback-text {
          font-size: 12px;
          color: #64748b;
          word-break: break-all;
          margin-top: 25px;
        }
        .footer {
          background-color: #0b1120;
          padding: 20px;
          text-align: center;
          font-size: 12px;
          color: #64748b;
          border-top: 1px solid #1e293b;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo-circle">A</div>
          <h1>AJAIA DOCS</h1>
        </div>
        <div class="content">
          <h2>Password Reset Request</h2>
          <p>We received a request to reset your password for your Ajaia Docs account.</p>
          <p>Please click the button below to choose a new password. This reset link is only valid for <strong>1 hour</strong>.</p>

          <div class="btn-wrapper">
            <a href="${safeResetLink}" class="btn">Reset Password</a>
          </div>

          <div class="warning-box">
            If you did not request a password reset, please ignore this email or contact support if you suspect unauthorized access.
          </div>

          <p class="fallback-text">
            If the button doesn&apos;t work, copy and paste this link into your browser:<br>
            <a href="${safeResetLink}" style="color: #f59e0b;">${safeResetLink}</a>
          </p>
        </div>
        <div class="footer">
          <p>&copy; 2026 Ajaia Docs. Collaborative Document Workspace.</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

export function getDocumentSharedTemplate(input: {
  recipientName: string;
  sharedByName: string;
  documentTitle: string;
  documentUrl: string;
  role: ShareRole;
}): string {
  const safeRecipient = escapeHtml(input.recipientName);
  const safeSender = escapeHtml(input.sharedByName);
  const safeTitle = escapeHtml(input.documentTitle);
  const safeUrl = escapeHtml(input.documentUrl);
  const roleLabel = input.role === "EDITOR" ? "Editor" : "Viewer";

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Document Shared - Ajaia Docs</title>
      <style>
        body { font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0b1329; color: #f8fafc; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 40px auto; background: #111b36; border-radius: 12px; border: 1px solid #1e293b; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.5); }
        .header { background: linear-gradient(135deg, #1e1b4b, #312e81); padding: 30px 20px; text-align: center; border-bottom: 1px solid #312e81; }
        .logo-circle { display: inline-block; width: 50px; height: 50px; line-height: 50px; background: #6366f1; color: #ffffff; font-size: 24px; font-weight: 800; border-radius: 12px; margin-bottom: 15px; }
        .header h1 { margin: 0; color: #ffffff; font-size: 24px; font-weight: 700; letter-spacing: 0.5px; }
        .content { padding: 40px 30px; line-height: 1.6; color: #cbd5e1; }
        .highlight { color: #818cf8; font-weight: 600; }
        .btn-wrapper { text-align: center; margin: 30px 0; }
        .btn { display: inline-block; background: #6366f1; color: #ffffff !important; text-decoration: none; padding: 12px 28px; font-weight: 600; border-radius: 8px; }
        .footer { background-color: #0b1120; padding: 20px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #1e293b; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo-circle">A</div>
          <h1>AJAIA DOCS</h1>
        </div>
        <div class="content">
          <p>Hi <span class="highlight">${safeRecipient}</span>,</p>
          <p><strong>${safeSender}</strong> shared <strong>&ldquo;${safeTitle}&rdquo;</strong> with you as <strong>${roleLabel}</strong>.</p>
          <div class="btn-wrapper">
            <a href="${safeUrl}" class="btn">Open Document</a>
          </div>
        </div>
        <div class="footer">
          <p>&copy; 2026 Ajaia Docs. Collaborative Document Workspace.</p>
        </div>
      </div>
    </body>
    </html>
  `;
}
