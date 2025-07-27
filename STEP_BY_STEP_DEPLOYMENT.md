# Step-by-Step Deployment Instructions

## Step 1: Download Your Code from Replit

1. In Replit, click the three dots menu (⋯) next to "Files"
2. Select "Download as zip"
3. Extract the zip file to your computer
4. Open terminal/command prompt in the extracted folder

## Step 2: Create GitHub Repository

1. Go to [GitHub.com](https://github.com) and log in
2. Click the "+" button in top right, select "New repository"
3. Repository name: `the-donna`
4. Make it Public (for free Render deployment)
5. Don't initialize with README (we already have files)
6. Click "Create repository"

## Step 3: Push Code to GitHub

Copy and run these commands in your terminal (replace YOUR_USERNAME):

```bash
git init
git add .
git commit -m "Initial commit - The Donna Business Management App"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/the-donna.git
git push -u origin main
```

## Step 4: Set Up MongoDB Atlas

1. Go to [MongoDB Atlas](https://cloud.mongodb.com)
2. Sign up (free) or log in
3. Create new project: "The Donna Production"
4. Build a database → Free M0 cluster
5. Choose cloud provider (AWS recommended)
6. Choose region closest to you
7. Cluster name: "TheDonna" (or keep default)
8. Click "Create"

### Create Database User:
1. Security → Database Access → Add New Database User
2. Username: `donna_user`
3. Password: Generate secure password (save it!)
4. Database User Privileges: "Read and write to any database"
5. Click "Add User"

### Whitelist IP Address:
1. Security → Network Access → Add IP Address
2. Add "0.0.0.0/0" (allows access from anywhere)
3. Or add your specific IP for better security

### Get Connection String:
1. Database → Connect → Connect your application
2. Driver: Node.js, Version: 4.1 or later
3. Copy the connection string, it looks like:
```
mongodb+srv://donna_user:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
```
4. Replace `<password>` with your actual password
5. Add `/the_donna_production` before the `?` to specify database name:
```
mongodb+srv://donna_user:yourpassword@cluster0.xxxxx.mongodb.net/the_donna_production?retryWrites=true&w=majority
```

## Step 5: Deploy to Render

1. Go to [Render.com](https://render.com)
2. Sign up with GitHub (this connects automatically)
3. Click "New +" → "Web Service"
4. Find and select your "the-donna" repository
5. Configure the service:

### Basic Settings:
- **Name**: `the-donna-app` (or your preferred name)
- **Region**: Choose closest to your users
- **Branch**: `main`
- **Runtime**: `Node`

### Build & Deploy:
- **Build Command**: `npm install && npm run build`
- **Start Command**: `npm run start`

### Advanced Settings:
- **Health Check Path**: `/api/health`
- **Plan**: Free (can upgrade later)

## Step 6: Add Environment Variables

In Render dashboard, go to Environment tab and add:

1. **NODE_ENV**: `production`
2. **DATABASE_URL**: Your MongoDB Atlas connection string from Step 4
3. **OPENAI_API_KEY**: Your OpenAI API key (optional - leave empty for now)

## Step 7: Deploy

1. Click "Create Web Service"
2. Wait 5-10 minutes for build and deployment
3. Your app will be live at: `https://your-service-name.onrender.com`

## Step 8: Test Your Deployment

1. Visit your app URL
2. Try logging in with: `admin` / `admin123`
3. Check that features load correctly
4. Visit `/api/health` to confirm everything is working

## If You Get Stuck:

**Build fails?** Check the build logs in Render dashboard
**Can't connect to database?** Verify your MongoDB connection string
**App won't start?** Check that all environment variables are set correctly

## Cost Summary:
- GitHub: Free
- MongoDB Atlas: Free (M0 tier)
- Render: Free (with sleep after 15 min) or $7/month for always-on

Your app will be live and accessible to anyone with the URL!