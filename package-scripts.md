# Package Scripts Documentation

## Available Commands

### Development
```bash
npm run dev
```
- Starts development server with hot reload
- Runs TypeScript compiler with watch mode
- Enables MongoDB connection in development mode
- Access at: http://localhost:5000

### Production Build
```bash
npm run build
```
- Builds optimized production bundle
- Compiles frontend with Vite (static assets)
- Bundles backend with esbuild (server code)
- Output: `dist/` directory

### Production Start
```bash
npm run start
```
- Starts production server from built files
- Requires successful `npm run build` first
- Uses optimized Node.js runtime
- Configured for deployment platforms

### Type Checking
```bash
npm run check
```
- Runs TypeScript compiler without emitting files
- Validates all type definitions
- Useful for CI/CD validation

### Database Operations
```bash
npm run db:push
```
- Pushes schema changes to database
- No longer needed with MongoDB (schema-less)
- Kept for compatibility

## Environment Variables

### Required
- `NODE_ENV`: Set to "production" for deployment
- `MONGODB_URI`: MongoDB Atlas connection string

### Optional
- `OPENAI_API_KEY`: Enables AI features
- `PORT`: Server port (default: 5000)

## Deployment Commands

### Local Testing
```bash
npm run build && npm run start
```

### Health Check
```bash
curl http://localhost:5000/api/health
```

## MongoDB Connection
- Development: Uses `MONGODB_URI` from environment
- Production: Same connection string works across platforms
- Auto-retry and connection pooling enabled