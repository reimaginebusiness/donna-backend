# Client Registration Guide

## 🔗 Registration Link for Converted Clients

When you convert a lead to a client in the Admin Panel, provide them with this link:

**https://${REPL_SLUG}.${REPL_OWNER}.repl.co/register**

For your current Replit app, the registration link is:
**https://68d03a3b-dd65-4b1d-ae3e-da4fe379455f-00-172auprdpixm6.kirk.replit.dev/register**

You can also find your app URL by looking at the webview panel in your Replit workspace.

## 📋 Registration Process

### Step 1: Email Verification
1. Client visits the registration link
2. They enter their email address (the same email you used during conversion)
3. They click "Verify" button
4. System confirms: "✓ [Business Name] - Email verified!"

### Step 2: Account Creation
Once email is verified, they can:
1. Choose a username
2. Create a password (minimum 6 characters)
3. Confirm their password
4. Click "Create Account"

### Step 3: Login Access
After successful registration:
1. They're redirected to the login page
2. They can sign in with their new credentials
3. They get access to all features assigned during conversion

## 🎯 Current Test Client

**Email:** reimaginebusiness2025@gmail.com  
**Business:** test  
**Status:** ✅ Eligible for registration  
**Registration Link:** http://localhost:5000/register

## 📧 Email Integration (Optional)

Currently, the system logs:
```
SENDGRID_API_KEY environment variable not set - email functionality will be disabled
Failed to send welcome email to reimaginebusiness2025@gmail.com
```

To enable automatic email sending:
1. Set up SendGrid account
2. Get your API key
3. Add SENDGRID_API_KEY environment variable
4. Converted clients will automatically receive welcome emails with registration instructions

## 🔒 Security Features

- Email validation against converted client database
- Only clients converted by admin can register
- Existing account prevention (no duplicate registrations)
- Secure password requirements
- Session-based authentication

## 💡 Usage Instructions

1. **For New Conversions:** After converting a lead, give them the registration link
2. **For Email Integration:** Configure SendGrid for automatic email delivery
3. **For Production:** Replace localhost:5000 with your production domain

The registration system is fully operational and secure! 🎉