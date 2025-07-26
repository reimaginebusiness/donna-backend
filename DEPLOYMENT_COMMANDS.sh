#!/bin/bash
# Deployment Commands for The Donna - MongoDB Edition
# Execute these commands in sequence to deploy to Render

echo "🚀 Starting deployment process for The Donna..."

echo "📦 Step 1: Clean up Replit-specific files"
rm -f .replit
rm -f admin_session.txt donald_session.txt khraw_session.txt test_session.txt cookies.txt
rm -rf .config/ 2>/dev/null || true

echo "✅ Step 1 complete: Files cleaned"

echo "📂 Step 2: Initialize Git repository"
git init
git add .
git commit -m "Production ready: The Donna MongoDB Edition - Deploy to Render"

echo "✅ Step 2 complete: Git repository initialized"

echo "🔗 Step 3: Add GitHub remote (replace with your actual GitHub URL)"
echo "Run this command with your GitHub repository URL:"
echo "git remote add origin https://github.com/yourusername/donna-mongodb.git"
echo "git push -u origin main"

echo "✅ All local preparation complete!"
echo ""
echo "🌐 Next steps for Render deployment:"
echo "1. Create GitHub repository and push code"
echo "2. Go to render.com and create new Web Service"
echo "3. Connect your GitHub repository"
echo "4. Configure build/start commands (already set in render.yaml)"
echo "5. Add environment variables in Render dashboard"
echo "6. Deploy and verify!"
echo ""
echo "📋 Environment variables to add in Render:"
echo "NODE_ENV=production"
echo "MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/donna"
echo "OPENAI_API_KEY=sk-your-openai-key (optional)"
echo ""
echo "🎯 Expected deployment time: 30 minutes total"