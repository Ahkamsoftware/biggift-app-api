"""
Email Template Service

Enterprise-grade HTML email templates for employee invitations with
responsive design, mobile optimization, and plain-text fallbacks.
"""

from typing import Tuple, Optional
from app.core.email.config import email_config


class EmailTemplateService:
    """Service for rendering email templates"""

    @staticmethod
    def render_employee_invite(
        employee_name: str,
        vendor_name: str,
        setup_link: str,
        expiry_hours: int = 72,
    ) -> Tuple[str, str]:
        """
        Render employee invitation email template.

        Args:
            employee_name: Employee full name
            vendor_name: Vendor/company name
            setup_link: Password setup link
            expiry_hours: Token expiry duration

        Returns:
            Tuple[html_body, text_body]: HTML and plain text versions
        """
        html_body = f"""
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title>Welcome to {vendor_name}</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7fa;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f4f7fa;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <!-- Main Container -->
                <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); max-width: 600px;">
                    
                    <!-- Header with Logo -->
                    <tr>
                        <td align="center" style="padding: 40px 40px 20px 40px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 8px 8px 0 0;">
                            <img src="{email_config.COMPANY_LOGO_URL}" alt="{email_config.PLATFORM_NAME}" style="height: 50px; display: block; margin-bottom: 20px;">
                            <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 600; letter-spacing: -0.5px;">
                                Welcome to {vendor_name}!
                            </h1>
                        </td>
                    </tr>
                    
                    <!-- Main Content -->
                    <tr>
                        <td style="padding: 40px;">
                            <p style="margin: 0 0 16px 0; color: #333333; font-size: 16px; line-height: 24px;">
                                Hi <strong>{employee_name}</strong>,
                            </p>
                            
                            <p style="margin: 0 0 16px 0; color: #555555; font-size: 16px; line-height: 24px;">
                                You've been invited to join <strong>{vendor_name}</strong> on the {email_config.PLATFORM_NAME} platform. 
                                We're excited to have you on board!
                            </p>
                            
                            <p style="margin: 0 0 24px 0; color: #555555; font-size: 16px; line-height: 24px;">
                                To get started, please set up your account password by clicking the button below:
                            </p>
                            
                            <!-- CTA Button -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                                <tr>
                                    <td align="center" style="padding: 0 0 24px 0;">
                                        <a href="{setup_link}" 
                                           style="display: inline-block; 
                                                  padding: 16px 48px; 
                                                  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                                                  color: #ffffff; 
                                                  text-decoration: none; 
                                                  border-radius: 6px; 
                                                  font-size: 16px; 
                                                  font-weight: 600;
                                                  box-shadow: 0 4px 6px rgba(102, 126, 234, 0.4);">
                                            Set Your Password
                                        </a>
                                    </td>
                                </tr>
                            </table>
                            
                            <!-- Alternative Link -->
                            <p style="margin: 0 0 8px 0; color: #777777; font-size: 14px; line-height: 20px;">
                                Or copy and paste this link into your browser:
                            </p>
                            <p style="margin: 0 0 24px 0; padding: 12px; background-color: #f8f9fa; border-radius: 4px; word-break: break-all;">
                                <a href="{setup_link}" style="color: #667eea; text-decoration: none; font-size: 13px;">
                                    {setup_link}
                                </a>
                            </p>
                            
                            <!-- Expiry Notice -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom: 24px;">
                                <tr>
                                    <td style="padding: 16px; background-color: #fff3cd; border-left: 4px solid #ffc107; border-radius: 4px;">
                                        <p style="margin: 0; color: #856404; font-size: 14px; line-height: 20px;">
                                            ⏰ <strong>Important:</strong> This invitation link will expire in <strong>{expiry_hours} hours</strong>.
                                        </p>
                                    </td>
                                </tr>
                            </table>
                            
                            <!-- Security Notice -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom: 24px;">
                                <tr>
                                    <td style="padding: 16px; background-color: #d4edda; border-left: 4px solid #28a745; border-radius: 4px;">
                                        <p style="margin: 0; color: #155724; font-size: 14px; line-height: 20px;">
                                            🔒 <strong>Security Note:</strong> This link is unique to you and should not be shared. 
                                            If you didn't expect this invitation, please contact your administrator.
                                        </p>
                                    </td>
                                </tr>
                            </table>
                            
                            <p style="margin: 0 0 8px 0; color: #555555; font-size: 16px; line-height: 24px;">
                                Best regards,
                            </p>
                            <p style="margin: 0; color: #555555; font-size: 16px; line-height: 24px; font-weight: 600;">
                                The {vendor_name} Team
                            </p>
                        </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                        <td style="padding: 30px 40px; background-color: #f8f9fa; border-radius: 0 0 8px 8px; border-top: 1px solid #e9ecef;">
                            <p style="margin: 0 0 12px 0; color: #6c757d; font-size: 13px; line-height: 18px; text-align: center;">
                                Need help? Contact our support team at 
                                <a href="mailto:{email_config.SUPPORT_EMAIL}" style="color: #667eea; text-decoration: none;">
                                    {email_config.SUPPORT_EMAIL}
                                </a>
                            </p>
                            <p style="margin: 0; color: #adb5bd; font-size: 12px; line-height: 18px; text-align: center;">
                                © {email_config.PLATFORM_NAME} · Powered by {email_config.PLATFORM_NAME}
                            </p>
                            <p style="margin: 8px 0 0 0; color: #adb5bd; font-size: 11px; line-height: 16px; text-align: center;">
                                This is an automated message. Please do not reply to this email.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
"""

        # Plain text fallback
        text_body = f"""
Welcome to {vendor_name}!

Hi {employee_name},

You've been invited to join {vendor_name} on the {email_config.PLATFORM_NAME} platform.

To get started, please set up your account password by visiting:
{setup_link}

IMPORTANT: This invitation link will expire in {expiry_hours} hours.

SECURITY NOTE: This link is unique to you and should not be shared. 
If you didn't expect this invitation, please contact your administrator.

Need help? Contact us at {email_config.SUPPORT_EMAIL}

Best regards,
The {vendor_name} Team

---
© {email_config.PLATFORM_NAME}
This is an automated message. Please do not reply to this email.
"""

        return html_body, text_body

    @staticmethod
    def render_password_reset(
        user_name: str,
        reset_link: str,
        expiry_hours: int = 24,
    ) -> Tuple[str, str]:
        """
        Render password reset email template.

        Args:
            user_name: User full name
            reset_link: Password reset link
            expiry_hours: Token expiry duration

        Returns:
            Tuple[html_body, text_body]: HTML and plain text versions
        """
        html_body = f"""
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Password Reset Request</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7fa;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f4f7fa;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); max-width: 600px;">
                    
                    <tr>
                        <td align="center" style="padding: 40px 40px 20px 40px; background-color: #dc3545; border-radius: 8px 8px 0 0;">
                            <h1 style="margin: 0; color: #ffffff; font-size: 26px; font-weight: 600;">
                                🔐 Password Reset Request
                            </h1>
                        </td>
                    </tr>
                    
                    <tr>
                        <td style="padding: 40px;">
                            <p style="margin: 0 0 16px 0; color: #333333; font-size: 16px; line-height: 24px;">
                                Hi <strong>{user_name}</strong>,
                            </p>
                            
                            <p style="margin: 0 0 16px 0; color: #555555; font-size: 16px; line-height: 24px;">
                                We received a request to reset your password. Click the button below to create a new password:
                            </p>
                            
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                                <tr>
                                    <td align="center" style="padding: 0 0 24px 0;">
                                        <a href="{reset_link}" 
                                           style="display: inline-block; 
                                                  padding: 16px 48px; 
                                                  background-color: #dc3545; 
                                                  color: #ffffff; 
                                                  text-decoration: none; 
                                                  border-radius: 6px; 
                                                  font-size: 16px; 
                                                  font-weight: 600;">
                                            Reset Password
                                        </a>
                                    </td>
                                </tr>
                            </table>
                            
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom: 24px;">
                                <tr>
                                    <td style="padding: 16px; background-color: #fff3cd; border-left: 4px solid #ffc107; border-radius: 4px;">
                                        <p style="margin: 0; color: #856404; font-size: 14px; line-height: 20px;">
                                            ⏰ This link will expire in <strong>{expiry_hours} hours</strong>.
                                        </p>
                                    </td>
                                </tr>
                            </table>
                            
                            <p style="margin: 0; color: #777777; font-size: 14px; line-height: 20px;">
                                If you didn't request this password reset, please ignore this email or contact support if you have concerns.
                            </p>
                        </td>
                    </tr>
                    
                    <tr>
                        <td style="padding: 30px 40px; background-color: #f8f9fa; border-radius: 0 0 8px 8px; border-top: 1px solid #e9ecef;">
                            <p style="margin: 0; color: #6c757d; font-size: 13px; line-height: 18px; text-align: center;">
                                Need help? Contact us at 
                                <a href="mailto:{email_config.SUPPORT_EMAIL}" style="color: #667eea; text-decoration: none;">
                                    {email_config.SUPPORT_EMAIL}
                                </a>
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
"""

        text_body = f"""
Password Reset Request

Hi {user_name},

We received a request to reset your password.

To reset your password, visit:
{reset_link}

IMPORTANT: This link will expire in {expiry_hours} hours.

If you didn't request this password reset, please ignore this email.

Need help? Contact us at {email_config.SUPPORT_EMAIL}

---
{email_config.PLATFORM_NAME}
"""

        return html_body, text_body

    @staticmethod
    def render_welcome_email(
        user_name: str,
        platform_name: Optional[str] = None,
    ) -> Tuple[str, str]:
        """
        Render welcome email for newly activated users.

        Args:
            user_name: User full name
            platform_name: Optional platform name override

        Returns:
            Tuple[html_body, text_body]: HTML and plain text versions
        """
        platform = platform_name or email_config.PLATFORM_NAME

        html_body = f"""
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome to {platform}</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7fa;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f4f7fa;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); max-width: 600px;">
                    
                    <tr>
                        <td align="center" style="padding: 40px; background: linear-gradient(135deg, #28a745 0%, #20c997 100%); border-radius: 8px 8px 0 0;">
                            <h1 style="margin: 0; color: #ffffff; font-size: 32px; font-weight: 600;">
                                🎉 Welcome to {platform}!
                            </h1>
                        </td>
                    </tr>
                    
                    <tr>
                        <td style="padding: 40px;">
                            <p style="margin: 0 0 16px 0; color: #333333; font-size: 16px; line-height: 24px;">
                                Hi <strong>{user_name}</strong>,
                            </p>
                            
                            <p style="margin: 0 0 16px 0; color: #555555; font-size: 16px; line-height: 24px;">
                                Your account has been successfully activated! You're all set to start using the platform.
                            </p>
                            
                            <p style="margin: 0; color: #555555; font-size: 16px; line-height: 24px;">
                                If you have any questions, our support team is here to help.
                            </p>
                        </td>
                    </tr>
                    
                    <tr>
                        <td style="padding: 30px 40px; background-color: #f8f9fa; border-radius: 0 0 8px 8px;">
                            <p style="margin: 0; color: #6c757d; font-size: 13px; text-align: center;">
                                <a href="mailto:{email_config.SUPPORT_EMAIL}" style="color: #667eea; text-decoration: none;">
                                    {email_config.SUPPORT_EMAIL}
                                </a>
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
"""

        text_body = f"""
Welcome to {platform}!

Hi {user_name},

Your account has been successfully activated! You're all set to start using the platform.

If you have any questions, contact us at {email_config.SUPPORT_EMAIL}

Best regards,
The {platform} Team
"""

        return html_body, text_body

    @staticmethod
    def render_generated_credentials(
        employee_name: str,
        vendor_name: str,
        login_email: str,
        password: str,
        login_link: str,
    ) -> Tuple[str, str]:
        """
        Render email containing auto-generated credentials.
        """
        html_body = f"""
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome to {vendor_name}</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7fa;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f4f7fa;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); max-width: 600px;">
                    <tr>
                        <td align="center" style="padding: 40px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 8px 8px 0 0;">
                            <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 600;">
                                Welcome to {vendor_name}!
                            </h1>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 40px;">
                            <p style="margin: 0 0 16px 0; color: #333333; font-size: 16px; line-height: 24px;">
                                Hi <strong>{employee_name}</strong>,
                            </p>
                            <p style="margin: 0 0 16px 0; color: #555555; font-size: 16px; line-height: 24px;">
                                Your account for <strong>{vendor_name}</strong> has been created. Here are your temporary login credentials:
                            </p>
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom: 24px;">
                                <tr>
                                    <td style="padding: 16px; background-color: #f8f9fa; border-left: 4px solid #667eea; border-radius: 4px;">
                                        <p style="margin: 0 0 8px 0; color: #333; font-size: 15px;"><strong>Email:</strong> {login_email}</p>
                                        <p style="margin: 0; color: #333; font-size: 15px;"><strong>Password:</strong> <span style="font-family: monospace; font-size: 16px;">{password}</span></p>
                                    </td>
                                </tr>
                            </table>
                            <p style="margin: 0 0 24px 0; color: #555555; font-size: 16px; line-height: 24px;">
                                Please login and change your password immediately.
                            </p>
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                                <tr>
                                    <td align="center" style="padding: 0 0 24px 0;">
                                        <a href="{login_link}" 
                                           style="display: inline-block; padding: 16px 48px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 16px; font-weight: 600;">
                                            Login to Your Account
                                        </a>
                                    </td>
                                </tr>
                            </table>
                            <p style="margin: 0 0 8px 0; color: #555555; font-size: 16px; line-height: 24px;">
                                Best regards,
                            </p>
                            <p style="margin: 0; color: #555555; font-size: 16px; line-height: 24px; font-weight: 600;">
                                The {vendor_name} Team
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
"""
        
        text_body = f"""
Welcome to {vendor_name}!

Hi {employee_name},

Your account for {vendor_name} has been created. Here are your temporary login credentials:

Email: {login_email}
Password: {password}

Please login and change your password immediately:
{login_link}

Best regards,
The {vendor_name} Team
"""
        return html_body, text_body

