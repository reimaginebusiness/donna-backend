# The Donna - Render Deployment Guide

## Overview
This guide walks you through deploying The Donna business management application to Render.com, a modern cloud platform that provides seamless deployment for full-stack applications.

## Prerequisites
- GitHub account with The Donna repository
- Render.com account (free tier available)
- MongoDB Atlas account (for production database)
- OpenAI API key (for AI features)

## Step 1: Prepare Your Repository

### 1.1 Ensure Your Code is in GitHub
1. Create a new repository on GitHub called `the-donna`
2. Push your current code to the repository:
```bash
git init
git add .
git commit -m "Initial commit - The Donna application"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/the-donna.git
git push -u origin main
```

### 1.2 Environment Variables Setup
The application requires these environment variables:
- `NODE_ENV=production`
- `DATABASE_URL` (MongoDB connection string)
- `OPENAI_API_KEY` (for AI features)

## Step 2: Database Setup (MongoDB Atlas)

### 2.1 Create MongoDB Atlas Cluster
1. Go to [MongoDB Atlas](https://cloud.mongodb.com/)
2. Create a new project called "The Donna Production"
3. Create a new cluster (free M0 tier is sufficient to start)
4. Create a database user with read/write permissions
5. Add your IP address to the IP Access List (or use 0.0.0.0/0 for all IPs)

### 2.2 Get Connection String
1. Click "Connect" on your cluster
2. Choose "Connect your application"
3. Copy the connection string (it looks like):
   ```
   mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/the_donna_production?retryWrites=true&w=majority
   ```

## Step 3: Deploy to Render

### 3.1 Create Render Account
1. Go to [Render.com](https://render.com)
2. Sign up using your GitHub account
3. This will automatically connect your GitHub repositories

### 3.2 Create Web Service
1. Click "New +" → "Web Service"
2. Connect your GitHub repository (`the-donna`)
3. Configure the service:
   - **Name**: `the-donna-app`
   - **Region**: Choose closest to your users
   - **Branch**: `main`
   - **Runtime**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm run start`
   - **Plan**: Free (can upgrade later)

### 3.3 Configure Environment Variables
In the Render dashboard, add these environment variables:

1. **NODE_ENV**: `production`
2. **DATABASE_URL**: Your MongoDB Atlas connection string
3. **OPENAI_API_KEY**: Your OpenAI API key

### 3.4 Advanced Settings
- **Health Check Path**: `/api/health`
- **Auto-Deploy**: Enable for automatic deployments on git push

## Step 4: Post-Deployment Setup

### 4.1 Verify Deployment
1. Wait for the build to complete (5-10 minutes)
2. Visit your app URL (provided by Render)
3. Check the logs for any errors
4. Test the login functionality

### 4.2 Test Core Features
1. **Authentication**: Try logging in with admin/admin123
2. **Database Connection**: Check if data loads properly
3. **AI Features**: Test the AI insights (requires OpenAI API key)

## Step 5: Domain Setup (Optional)

### 5.1 Custom Domain
1. In Render dashboard, go to Settings → Custom Domains
2. Add your domain (e.g., `app.yourdomain.com`)
3. Update your DNS records as instructed
4. SSL certificate is automatically provided

## Step 6: Monitoring and Maintenance

### 6.1 Health Checks
- Render automatically monitors `/api/health` endpoint
- Check logs regularly for any issues
- Set up notification preferences

### 6.2 Scaling
- Start with Free tier
- Upgrade to Starter ($7/month) for better performance
- Consider Pro plan for production workloads

## Troubleshooting

### Common Issues

**Build Failures:**
- Check that all dependencies are in package.json
- Ensure build command is correct
- Review build logs for specific errors

**Database Connection Issues:**
- Verify MongoDB Atlas IP whitelist
- Check connection string format
- Ensure database user has proper permissions

**Environment Variables:**
- Double-check all required variables are set
- Restart the service after changing variables
- Use Render's environment variable sync feature

**Performance Issues:**
- Upgrade from Free to Starter plan
- Optimize database queries
- Consider adding Redis for caching

## Deployment Commands

### Manual Deployment
```bash
# Trigger deployment via git push
git add .
git commit -m "Deploy to production"
git push origin main
```

### Environment Management
```bash
# Local environment for testing
NODE_ENV=production npm run build
npm run start
```

## Support

### Render Support
- [Render Documentation](https://render.com/docs)
- [Render Community](https://community.render.com/)
- [Render Status Page](https://status.render.com/)

### MongoDB Atlas Support
- [MongoDB Atlas Documentation](https://docs.atlas.mongodb.com/)
- [MongoDB Community](https://community.mongodb.com/)

## Cost Estimation

### Free Tier Limits
- **Render Free**: 750 hours/month, sleeps after 15 minutes of inactivity
- **MongoDB Atlas Free**: 512 MB storage, shared clusters

### Paid Plans
- **Render Starter**: $7/month - Always on, custom domains
- **MongoDB Atlas M2**: $9/month - Dedicated clusters, 2GB storage

## Security Considerations

1. **Environment Variables**: Never commit sensitive data to git
2. **Database Access**: Use IP whitelisting when possible
3. **API Keys**: Rotate OpenAI API keys regularly
4. **HTTPS**: Enabled by default on Render
5. **Database Encryption**: Enabled by default on MongoDB Atlas

## Next Steps After Deployment

1. **User Onboarding**: Set up your first business profiles
2. **Data Migration**: Import existing business data if needed
3. **Team Access**: Add team members with appropriate roles
4. **Backup Strategy**: Set up automated database backups
5. **Monitoring**: Implement application monitoring and alerts

Your application will be available at: `https://the-donna-app.onrender.com`

For any deployment issues, check the Render logs and refer to this guide's troubleshooting section.