# The Donna - Business Management Application

A comprehensive business management platform built with modern full-stack technologies, designed to help small and medium enterprises with intelligent operational tools and robust user access management.

## Features

- **Daily Entries**: Financial and stock transaction management
- **Stock Tracker**: Inventory management with real-time calculations
- **Cash Pulse**: Cash flow monitoring with payment method breakdown
- **Profit Lens**: Financial analysis and profitability metrics
- **Business Drivers**: Key performance indicators and insights
- **Agent Dashboard**: AI-powered business insights and recommendations
- **AI Features**: Generative AI for business planning and analysis
- **Admin Panel**: User management and access control
- **CRM System**: Customer relationship management tools

## Technology Stack

- **Frontend**: React + TypeScript, Tailwind CSS, Shadcn/ui
- **Backend**: Node.js + Express, MongoDB with Mongoose
- **Authentication**: Passport.js with session management
- **AI Integration**: OpenAI GPT-4 for business insights
- **Build Tools**: Vite, ESBuild

## Quick Start

### Development
```bash
npm install
npm run dev
```

### Production Build
```bash
npm run build
npm run start
```

## Deployment

This application is ready for deployment on Render.com. See deployment guides:

- [Quick Start Guide](./RENDER_QUICK_START.md)
- [Detailed Deployment Guide](./DEPLOYMENT_GUIDE.md)
- [Deployment Checklist](./DEPLOYMENT_CHECKLIST.md)

## Environment Variables

Required for production:
- `NODE_ENV=production`
- `DATABASE_URL` - MongoDB Atlas connection string
- `OPENAI_API_KEY` - OpenAI API key (optional)

## Default Credentials

- **Username**: admin
- **Password**: admin123

## Health Check

The application includes a health check endpoint at `/api/health` for monitoring.

## License

MIT