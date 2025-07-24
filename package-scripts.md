# MongoDB Migration Commands

## Setup & Testing
```bash
# Test MongoDB connection
npx tsx server/mongodb-setup.ts

# Test connection (basic)
npx tsx server/mongodb-connection.ts
```

## Migration Process
```bash
# Execute full migration
npx tsx server/migrate.ts

# Validate migration only
npx tsx -e "import { dataMigration } from './server/data-migration'; dataMigration.validateMigration().then(console.log)"
```

## Current Status
- ✅ MongoDB models and storage layer complete
- ✅ Migration scripts ready
- ⏳ Waiting for MONGODB_URI secret configuration
- ⏳ May need IP whitelisting in MongoDB Atlas

## Next Steps
1. Configure MONGODB_URI as environment secret
2. Run setup test: `npx tsx server/mongodb-setup.ts`
3. Execute migration: `npx tsx server/migrate.ts`
4. Validate results and switch application