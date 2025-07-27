# Quick Start: Deploy The Donna to Render

## 1. Prerequisites
- GitHub repository with your code
- MongoDB Atlas account (free tier)
- OpenAI API key (optional, for AI features)

## 2. Push to GitHub
```bash
git init
git add .
git commit -m "Initial deployment to Render"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/the-donna.git
git push -u origin main
```

## 3. Set up MongoDB Atlas
1. Go to [MongoDB Atlas](https://cloud.mongodb.com)
2. Create new project: "The Donna Production"
3. Create free M0 cluster
4. Create database user with read/write access
5. Get connection string (replace `<password>` with your password):
   ```
   mongodb+srv://username:<password>@cluster0.xxxxx.mongodb.net/the_donna_production?retryWrites=true&w=majority
   ```

## 4. Deploy to Render
1. Go to [Render.com](https://render.com) and connect GitHub
2. Click "New +" → "Web Service"
3. Select your repository
4. Configure:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm run start`
   - **Health Check Path**: `/api/health`

## 5. Environment Variables
Add these in Render dashboard:
- `NODE_ENV`: `production`
- `DATABASE_URL`: Your MongoDB Atlas connection string
- `OPENAI_API_KEY`: Your OpenAI API key (optional)

## 6. Deploy
Click "Create Web Service" and wait 5-10 minutes for deployment.

Your app will be live at: `https://your-app-name.onrender.com`

## Default Login
- Username: `admin`
- Password: `admin123`

## Cost
- **Render Free Tier**: $0/month (sleeps after 15 min inactivity)
- **MongoDB Atlas Free**: $0/month (512MB storage)
- **Render Starter**: $7/month (always on, custom domains)

## Need Help?
See the full [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for detailed instructions and troubleshooting.