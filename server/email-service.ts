import { MailService } from '@sendgrid/mail';

if (!process.env.SENDGRID_API_KEY) {
  console.warn("SENDGRID_API_KEY environment variable not set - email functionality will be disabled");
}

const mailService = new MailService();
if (process.env.SENDGRID_API_KEY) {
  mailService.setApiKey(process.env.SENDGRID_API_KEY);
}

interface EmailParams {
  to: string;
  from: string;
  subject: string;
  text?: string;
  html?: string;
}

export async function sendEmail(params: EmailParams): Promise<boolean> {
  if (!process.env.SENDGRID_API_KEY) {
    console.error('SendGrid API key not configured - cannot send email');
    return false;
  }

  try {
    await mailService.send({
      to: params.to,
      from: params.from,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
    console.log(`Email sent successfully to ${params.to}`);
    return true;
  } catch (error) {
    console.error('SendGrid email error:', error);
    return false;
  }
}

export function generateWelcomeEmail(clientName: string, appUrl: string): { subject: string; html: string; text: string } {
  const subject = "Welcome to The Donna - Your AI Business Management Assistant";
  
  const text = `Hi ${clientName},

On behalf of the entire team, we want to extend a huge congratulations and a warm welcome to The Donna! We are so excited to have you on board.

Thank you for choosing us to be your AI-powered business management assistant. Our mission is to provide you with the visibility and guidance you need to take control of your finances and drive your business forward with confidence.

You can now log in and get started by clicking the link below.

${appUrl}

We're here to support you every step of the way. If you have any questions, please don't hesitate to reach out.

Welcome to the Donna family!

Best regards,
The Donna Team`;

  const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome to The Donna</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; text-align: center; padding: 30px 20px; }
        .header h1 { margin: 0; font-size: 28px; font-weight: 700; }
        .content { padding: 40px 30px; }
        .welcome-text { font-size: 18px; margin-bottom: 25px; }
        .cta-button { display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; text-decoration: none; padding: 15px 30px; border-radius: 8px; font-weight: 600; font-size: 16px; margin: 20px 0; transition: transform 0.2s; }
        .cta-button:hover { transform: translateY(-2px); }
        .footer { background-color: #f8f9fa; padding: 20px 30px; text-align: center; color: #666; font-size: 14px; }
        .highlight { color: #667eea; font-weight: 600; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Welcome to The Donna!</h1>
            <p style="margin: 10px 0 0 0; opacity: 0.9;">Your AI-Powered Business Management Assistant</p>
        </div>
        
        <div class="content">
            <p class="welcome-text">Hi <strong>${clientName}</strong>,</p>
            
            <p>On behalf of the entire team, we want to extend a huge congratulations and a warm welcome to <span class="highlight">The Donna</span>! We are so excited to have you on board.</p>
            
            <p>Thank you for choosing us to be your AI-powered business management assistant. Our mission is to provide you with the visibility and guidance you need to take control of your finances and drive your business forward with confidence.</p>
            
            <p style="text-align: center;">
                <a href="${appUrl}" class="cta-button">Access The Donna App</a>
            </p>
            
            <p>We're here to support you every step of the way. If you have any questions, please don't hesitate to reach out.</p>
            
            <p><strong>Welcome to the Donna family!</strong></p>
            
            <p style="margin-top: 30px;">Best regards,<br><strong>The Donna Team</strong></p>
        </div>
        
        <div class="footer">
            <p>This email was sent from your Donna admin panel. If you have any questions, please contact your administrator.</p>
        </div>
    </div>
</body>
</html>`;

  return { subject, html, text };
}