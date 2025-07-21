# The Donna - Business Management Application

A comprehensive business management application designed for small business owners, featuring AI-powered insights, inventory management, cash flow tracking, and intelligent business analytics.

## 🌟 Features

### Core Business Management
- **Daily Entries**: Quick transaction recording with mobile-friendly interface
- **Stock Tracker**: Complete inventory management with low stock alerts
- **Cash Pulse**: Real-time cash flow monitoring with payment tracking
- **Profit Lens**: Financial analysis and profitability metrics
- **Credit Management**: Advanced credit sales and settlement tracking

### AI-Powered Intelligence
- **Business Insights**: Plain-language AI advice for small business owners
- **Trend Predictions**: 3/6/12-month forecasting with confidence levels
- **What-If Scenarios**: Strategic planning with optimistic/realistic/pessimistic outcomes
- **Smart Recommendations**: Actionable business advice in everyday language

### User Experience
- **Mobile-First Design**: Responsive interface optimized for phones and tablets
- **Plain Language**: Zero business jargon - speaks like a helpful friend
- **Export Capabilities**: CSV/JSON export for all business data
- **Real-Time Updates**: Live data synchronization across all features

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- PostgreSQL database
- OpenAI API key (optional, for AI features)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/donna-business-app.git
   cd donna-business-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   # Create .env file
   DATABASE_URL=postgresql://username:password@host:port/database
   OPENAI_API_KEY=your_openai_api_key_here  # Optional
   NODE_ENV=development
   ```

4. **Set up database**
   ```bash
   npm run db:push
   ```

5. **Start development server**
   ```bash
   npm run dev
   ```

6. **Open your browser**
   Navigate to `http://localhost:5000`

### Production Deployment

1. **Build the application**
   ```bash
   npm run build
   ```

2. **Start production server**
   ```bash
   npm run start
   ```

## 🏗️ Project Structure

```
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/         # Application pages
│   │   └── lib/           # Utilities and configurations
├── server/                # Backend Express.js API
│   ├── routes.ts          # API route definitions
│   ├── storage.ts         # Database operations
│   └── ai-insights.ts     # AI integration logic
├── shared/                # Shared types and schemas
│   └── schema.ts          # Database schema and types
└── dist/                  # Production build output
```

## 🛠️ Technology Stack

### Frontend
- **React 18** with TypeScript
- **Tailwind CSS** for styling
- **Shadcn/ui** component library
- **TanStack Query** for state management
- **Wouter** for routing
- **Recharts** for data visualization

### Backend
- **Node.js** with Express.js
- **TypeScript** with ES modules
- **Drizzle ORM** for database operations
- **Zod** for validation
- **OpenAI API** for business insights

### Database
- **PostgreSQL** (Neon serverless compatible)
- **Drizzle Kit** for migrations

## 📊 API Endpoints

### Core Business Data
- `GET/POST /api/inventory` - Inventory management
- `GET/POST /api/transactions` - Stock transactions
- `GET/POST /api/cash-entries` - Cash flow entries
- `GET/POST /api/credit-entries` - Credit management
- `POST /api/credit-entries/:id/settle` - Credit settlements

### AI & Analytics
- `POST /api/ai/insights` - Business insights
- `POST /api/ai/predictions` - Trend predictions
- `POST /api/ai/scenarios` - What-if scenarios
- `GET /api/health` - System health check

## 🔧 Configuration

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `OPENAI_API_KEY` | No | OpenAI API key for AI features |
| `NODE_ENV` | No | Environment (development/production) |

### Database Setup

The application uses Drizzle ORM with PostgreSQL. Schema is defined in `shared/schema.ts`.

**Key Tables:**
- `inventory` - Product catalog and stock levels
- `transactions` - Stock movements and quantity tracking
- `cash_entries` - Financial transactions and payments
- `credit_entries` - Credit sales and purchase tracking

## 🚢 Deployment Options

### Replit (Current)
- Configured for Replit Deployments
- Automatic scaling and SSL
- Built-in PostgreSQL integration

### Render (Recommended for Production)
- Node.js environment compatibility
- PostgreSQL add-on support
- Custom domain support
- Automatic deployments from GitHub

### Other Platforms
Compatible with any Node.js hosting platform:
- Vercel, Netlify, Railway
- AWS, Google Cloud, Azure
- DigitalOcean App Platform

## 🧪 Testing

### Manual Testing Scenarios
- **Café Owner (Donald)**: Daily sales, inventory, cash flow
- **Small Business (Khraw)**: Multi-product, supplier management
- **Mobile Usage**: Touch-friendly interface testing
- **AI Features**: Plain-language insights validation

### Health Monitoring
- Built-in health check endpoint: `/api/health`
- Database connection monitoring
- AI service availability checking

## 🎯 Target Users

Designed specifically for small business owners who:
- Need simple, jargon-free business management
- Want mobile-friendly transaction recording
- Require real-time cash flow visibility
- Benefit from AI-powered business insights
- Prefer actionable advice over complex analytics

## 📱 Mobile Optimization

- **Responsive Design**: Works seamlessly on phones, tablets, and desktop
- **Touch-Friendly**: Large tap targets and intuitive gestures
- **Offline Capability**: Core features work without internet connection
- **Fast Loading**: Optimized for mobile networks

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built with modern web technologies for optimal performance
- AI integration powered by OpenAI GPT-4
- Database hosted on Neon serverless PostgreSQL
- UI components from Shadcn/ui and Radix UI

---

**The Donna** - Making business management simple, intelligent, and accessible for everyone.