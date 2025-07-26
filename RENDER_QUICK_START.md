# Quick Start: Deploy Donna to Render

## 🚀 30-Minute Deployment Guide

### Step 1: Prepare Repository (5 minutes)
```bash
# Remove Replit-specific files
rm -f .replit admin_session.txt donald_session.txt khraw_session.txt test_session.txt cookies.txt
rm -rf .config/

# Initialize Git (if not already done)
git init
git add .
git commit -m "Production ready: Donna MongoDB Edition"

# Push to GitHub
git remote add origin https://github.com/yourusername/donna-app.git
git push -u origin main
```

### Step 2: Deploy to Render (10 minutes)
1. Go to [render.com](https://render.com) → Sign up/Login
2. Click "New +" → "Web Service" 
3. Connect GitHub repository
4. Configure:
   - **Build Command**: `npm run build`
   - **Start Command**: `npm run start`
   - **Node Version**: 18 (auto-detected)

### Step 3: Environment Variables (5 minutes)
In Render Dashboard → Environment tab, add:
```
NODE_ENV=production
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/donna
OPENAI_API_KEY=sk-your-openai-key (optional)
```

### Step 4: MongoDB Atlas Setup (5 minutes)
1. Go to MongoDB Atlas → Network Access
2. Add IP: `0.0.0.0/0` (or Render's specific IPs)
3. Save changes

### Step 5: Go Live (5 minutes)
1. Click "Deploy" in Render
2. Wait for build completion (~3-5 minutes)
3. Test: `https://your-app.onrender.com/api/health`

## ✅ Success Checklist
- [ ] Build completes without errors
- [ ] Health check returns "healthy" status
- [ ] Login page loads properly
- [ ] User authentication works
- [ ] Dashboard displays business data
- [ ] AI features generate insights (if OpenAI key provided)

## 🔧 Common Issues & Solutions

**Build fails**: Check Node.js version compatibility
**Database connection error**: Verify MONGODB_URI format and IP whitelist
**App won't start**: Check environment variables are set correctly

Your Donna app will be live at: `https://your-app-name.onrender.com`

**Total time: ~30 minutes from start to live application!**