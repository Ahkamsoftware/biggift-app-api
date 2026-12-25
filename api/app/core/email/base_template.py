"""
BigGift Email Base Template

Reusable HTML email wrapper with branded header, footer,
dark mode support, and mobile responsive design.
All 18+ email templates use this as the foundation.
"""

from app.core.email.config import email_config

BRAND_RED = "#DA251C"
SOCIAL_LINKS = {
    "instagram": {
        "url": "https://www.instagram.com/official_biggift/",
        "alt": "Instagram",
    },
    "facebook": {
        "url": "https://www.facebook.com/BIGGIFT19",
        "alt": "Facebook",
    },
    "linkedin": {
        "url": "https://www.linkedin.com/in/biggift-in-87ab1a384/",
        "alt": "LinkedIn",
    },
    "threads": {
        "url": "https://www.threads.com/@official_biggift",
        "alt": "Threads",
    },
    "pinterest": {
        "url": "https://in.pinterest.com/bgift1918/",
        "alt": "Pinterest",
    },
}


def _get_asset_url(path: str) -> str:
    base = email_config.FRONTEND_BASE_URL.rstrip("/")
    return f"{base}/{path.lstrip('/')}"


def _social_icon_cell(name: str) -> str:
    info = SOCIAL_LINKS[name]
    icon_url = _get_asset_url(f"/images/icon-{name}.svg")
    return f'''<td style="padding:0 4px;">
    <a href="{info['url']}" target="_blank" style="text-decoration:none;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr>
            <td align="center" valign="middle" width="36" height="36"
                class="social-icon-bg"
                style="width:36px;height:36px;background-color:#374151;border-radius:8px;">
                <img src="{icon_url}" alt="{info['alt']}" width="18" height="18" style="display:block;" />
            </td>
        </tr></table>
    </a>
</td>'''


def _get_dark_mode_css() -> str:
    return """
    <style>
        :root { color-scheme: light dark; }
        @media (prefers-color-scheme: dark) {
            .email-wrapper { background-color: #111827 !important; }
            .email-card { background-color: #1F2937 !important; box-shadow: 0 1px 3px rgba(0,0,0,0.3) !important; }
            .header-bg { background-color: #161E2E !important; }
            .header-divider { border-top-color: #374151 !important; }
            .header-subtitle { color: #9CA3AF !important; }
            .header-dash { color: #4B5563 !important; }
            .tagline-text { color: #E5E7EB !important; }
            .body-cell { background-color: #1F2937 !important; }
            .title-text { color: #F9FAFB !important; }
            .body-text { color: #D1D5DB !important; }
            .user-name { color: #F9FAFB !important; }
            .otp-box { background-color: #2D1B1A !important; border-color: #5C2D2A !important; }
            .otp-divider { border-left-color: #5C2D2A !important; }
            .highlight-box { background-color: #1E293B !important; border-color: #334155 !important; }
            .highlight-text { color: #E2E8F0 !important; }
            .warning-box { background-color: #2D2A1B !important; border-left-color: #F59E0B !important; }
            .warning-text { color: #FCD34D !important; }
            .success-box { background-color: #1B2D1E !important; border-left-color: #22C55E !important; }
            .success-text { color: #86EFAC !important; }
            .error-box { background-color: #2D1B1B !important; border-left-color: #EF4444 !important; }
            .error-text { color: #FCA5A5 !important; }
            .info-text { color: #D1D5DB !important; }
            .muted-text { color: #9CA3AF !important; }
            .footer-divider { border-top-color: #374151 !important; }
            .footer-cell { background-color: #1F2937 !important; }
            .footer-help { color: #9CA3AF !important; }
            .social-icon-bg { background-color: #4B5563 !important; }
            .footer-auto { color: #9CA3AF !important; }
            .detail-row { background-color: #1E293B !important; }
            .detail-label { color: #9CA3AF !important; }
            .detail-value { color: #F1F5F9 !important; }
            .cta-secondary { background-color: #374151 !important; color: #F9FAFB !important; }
        }
        @media only screen and (max-width: 480px) {
            .email-card { width: 100% !important; border-radius: 0 !important; }
            .email-wrapper-cell { padding: 0 !important; }
            .header-pad { padding: 16px 20px 12px 20px !important; }
            .tagline-pad { padding: 10px 16px 14px 16px !important; }
            .tagline-text { font-size: 11px !important; letter-spacing: 2px !important; }
            .body-cell { padding: 28px 20px 24px 20px !important; }
            .title-text { font-size: 20px !important; }
            .body-text { font-size: 14px !important; }
            .otp-box { padding: 16px 16px !important; }
            .otp-code { font-size: 28px !important; letter-spacing: 6px !important; }
            .otp-label { font-size: 11px !important; }
            .footer-pad { padding: 14px 20px 14px 20px !important; }
        }
        @media only screen and (max-width: 360px) {
            .otp-code { font-size: 24px !important; letter-spacing: 4px !important; }
            .brand-text { font-size: 18px !important; }
            .multi-text { font-size: 11px !important; }
        }
    </style>
    """


def _get_header() -> str:
    logo_url = _get_asset_url(
        "/lovable-uploads/0cbd2354-fcec-42dd-9018-4a574a4b908b.png"
    )
    return f'''<!-- HEADER -->
<tr>
    <td class="header-bg header-pad" style="background-color:#FAFAFA;padding:20px 32px 14px 32px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
            <td align="left" valign="middle" style="width:52px;">
                <img src="{logo_url}" alt="BIGGIFT" width="52" style="display:block;height:auto;" />
            </td>
            <td align="left" valign="middle" style="padding-left:14px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0;"><tr>
                    <td valign="middle" style="line-height:1;">
                        <span class="brand-text" style="font-size:22px;font-weight:800;color:#DA251C;letter-spacing:1px;vertical-align:middle;">BIGGIFT</span>
                        <span class="header-dash" style="color:#D1D5DB;font-weight:400;font-size:18px;vertical-align:middle;"> &ndash; </span>
                        <span class="multi-text" style="font-size:13px;font-weight:600;color:#DA251C;letter-spacing:1px;vertical-align:middle;">MULTI MARKETING</span>
                    </td>
                </tr><tr>
                    <td style="padding-top:2px;">
                        <span class="header-subtitle" style="font-size:11px;font-weight:500;color:#4B5563;letter-spacing:0.5px;">A Corporate Gifting Company &amp; Your Merchandise Partner.</span>
                    </td>
                </tr></table>
            </td>
        </tr></table>
    </td>
</tr>
<tr>
    <td class="header-bg" style="background-color:#FAFAFA;padding:0;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
            <td class="header-divider" style="border-top:1px solid #E5E7EB;height:1px;font-size:0;line-height:0;">&nbsp;</td>
        </tr></table>
    </td>
</tr>
<tr>
    <td class="header-bg tagline-pad" style="background-color:#FAFAFA;padding:12px 32px 16px 32px;">
        <p class="tagline-text" style="margin:0;font-size:13px;font-weight:400;color:#111827;text-transform:uppercase;letter-spacing:3px;line-height:20px;text-align:center;">THINK <span style="font-weight:800;color:#DA251C;">BIG.</span> THINK <span style="font-weight:800;color:#DA251C;">GIFT.</span> THINK <span style="font-weight:900;color:#DA251C;">BIGGIFT!</span></p>
    </td>
</tr>'''


def _get_footer() -> str:
    icons_html = "\n".join(
        _social_icon_cell(name)
        for name in ["instagram", "facebook", "linkedin", "threads", "pinterest"]
    )
    return f'''<!-- DIVIDER -->
<tr>
    <td style="padding:0;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
            <td class="footer-divider" style="border-top:1px solid #E5E7EB;height:1px;font-size:0;line-height:0;">&nbsp;</td>
        </tr></table>
    </td>
</tr>
<!-- FOOTER -->
<tr>
    <td class="footer-cell footer-pad" style="padding:16px 32px 16px 32px;">
        <p class="footer-help" style="margin:0 0 10px 0;font-size:13px;color:#4B5563;line-height:20px;text-align:center;">
            Need help? Reach us at
            <a href="mailto:info@biggift.in" style="color:#DA251C;text-decoration:none;font-weight:600;">info@biggift.in</a>
        </p>
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto 10px auto;"><tr>
            {icons_html}
        </tr></table>
        <p style="margin:0;font-size:11px;color:#DA251C;line-height:16px;text-align:center;">
            &copy; 2026 BIGGIFT &middot; Multi Marketing Company<br>
            <span class="footer-auto" style="color:#6B7280;">This is an automated message. Please do not reply to this email.</span>
        </p>
    </td>
</tr>'''


def wrap_email(title: str, body_html: str, preheader: str = "") -> str:
    """Wrap body content with the branded header, footer, dark mode and responsive CSS."""
    css = _get_dark_mode_css()
    header = _get_header()
    footer = _get_footer()
    preheader_div = ""
    if preheader:
        from html import escape
        preheader_div = f'<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">{escape(preheader)}</div>'

    return f'''<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="color-scheme" content="light dark">
    <meta name="supported-color-schemes" content="light dark">
    <title>{title}</title>
    <!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
    {css}
</head>
<body style="margin:0;padding:0;width:100%;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;background-color:#F3F4F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
    {preheader_div}
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="email-wrapper" style="background-color:#F3F4F6;">
        <tr>
            <td align="center" class="email-wrapper-cell" style="padding:32px 16px;">
                <table role="presentation" width="560" cellspacing="0" cellpadding="0" border="0" class="email-card" style="max-width:560px;width:100%;background-color:#FFFFFF;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
                    {header}
                    <tr><td class="body-cell" style="padding:40px 32px 32px 32px;">
                        {body_html}
                    </td></tr>
                    {footer}
                </table>
            </td>
        </tr>
    </table>
</body>
</html>'''


# ── Reusable body-level building blocks ──────────────────────────────

def heading(text: str) -> str:
    return f'<p class="title-text" style="margin:0 0 8px 0;font-size:22px;font-weight:700;color:#111827;line-height:28px;">{text}</p>'


def greeting(user_name: str, message: str) -> str:
    return f'<p class="body-text" style="margin:0 0 24px 0;font-size:15px;color:#6B7280;line-height:22px;">Hi <strong class="user-name" style="color:#111827;">{user_name}</strong>, {message}</p>'


def paragraph(text: str, css_class: str = "body-text", color: str = "#6B7280", margin_bottom: int = 16) -> str:
    return f'<p class="{css_class}" style="margin:0 0 {margin_bottom}px 0;font-size:15px;color:{color};line-height:22px;">{text}</p>'


def otp_block(code: str) -> str:
    return f'''<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:24px;"><tr>
    <td class="otp-box" style="padding:20px 24px;background-color:#FEF3F2;border-radius:10px;border:1px solid #FDE4E2;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
            <td align="left" valign="middle">
                <p class="otp-label" style="margin:0 0 4px 0;font-size:12px;font-weight:600;color:#DA251C;text-transform:uppercase;letter-spacing:1.5px;">Your verification code</p>
                <p class="otp-code" style="margin:0;font-size:36px;font-weight:800;color:#DA251C;letter-spacing:10px;font-family:'Courier New',Courier,monospace;line-height:1.2;">{code}</p>
            </td>
            <td align="right" valign="middle" class="otp-divider" style="border-left:1px solid #FDE4E2;padding-left:20px;width:80px;">
                <span style="display:inline-block;padding:8px 16px;background-color:#DA251C;color:#FFFFFF;font-size:12px;font-weight:600;border-radius:6px;line-height:16px;">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:inline;vertical-align:middle;margin-right:5px;"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy
                </span>
            </td>
        </tr></table>
    </td>
</tr></table>'''


def warning_box(text: str) -> str:
    return f'''<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:24px;"><tr>
    <td class="warning-box" style="padding:14px 16px;background-color:#FFFBEB;border-radius:8px;border-left:4px solid #F59E0B;">
        <p class="warning-text" style="margin:0;font-size:13px;color:#92400E;line-height:20px;">{text}</p>
    </td>
</tr></table>'''


def success_box(text: str) -> str:
    return f'''<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:24px;"><tr>
    <td class="success-box" style="padding:14px 16px;background-color:#F0FDF4;border-radius:8px;border-left:4px solid #22C55E;">
        <p class="success-text" style="margin:0;font-size:13px;color:#166534;line-height:20px;">{text}</p>
    </td>
</tr></table>'''


def error_box(text: str) -> str:
    return f'''<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:24px;"><tr>
    <td class="error-box" style="padding:14px 16px;background-color:#FEF2F2;border-radius:8px;border-left:4px solid #EF4444;">
        <p class="error-text" style="margin:0;font-size:13px;color:#991B1B;line-height:20px;">{text}</p>
    </td>
</tr></table>'''


def info_box(text: str) -> str:
    return f'''<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:24px;"><tr>
    <td class="highlight-box" style="padding:14px 16px;background-color:#EFF6FF;border-radius:8px;border-left:4px solid #3B82F6;">
        <p class="highlight-text" style="margin:0;font-size:13px;color:#1E40AF;line-height:20px;">{text}</p>
    </td>
</tr></table>'''


def detail_row(label: str, value: str) -> str:
    return f'''<tr>
    <td class="detail-label" style="padding:8px 12px;font-size:13px;color:#6B7280;font-weight:600;border-bottom:1px solid #F3F4F6;width:140px;">{label}</td>
    <td class="detail-value" style="padding:8px 12px;font-size:13px;color:#111827;border-bottom:1px solid #F3F4F6;">{value}</td>
</tr>'''


def detail_table(rows: list[tuple[str, str]]) -> str:
    rows_html = "\n".join(detail_row(label, value) for label, value in rows)
    return f'''<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="detail-row" style="margin-bottom:24px;background-color:#F9FAFB;border-radius:8px;overflow:hidden;">
    {rows_html}
</table>'''


def cta_button(text: str, url: str, secondary: bool = False) -> str:
    if secondary:
        style = "display:inline-block;padding:14px 36px;background-color:#F3F4F6;color:#111827;text-decoration:none;border-radius:8px;font-size:15px;font-weight:600;"
        cls = "cta-secondary"
    else:
        style = f"display:inline-block;padding:14px 36px;background-color:{BRAND_RED};color:#FFFFFF;text-decoration:none;border-radius:8px;font-size:15px;font-weight:600;"
        cls = ""
    return f'''<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:24px;"><tr>
    <td align="center">
        <a href="{url}" class="{cls}" style="{style}">{text}</a>
    </td>
</tr></table>'''


def muted_text(text: str) -> str:
    return f'<p class="info-text" style="margin:0;font-size:13px;color:#4B5563;line-height:20px;">{text}</p>'
