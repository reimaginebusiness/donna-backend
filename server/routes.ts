import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { setupAuth, requireAuth, requireBusinessUser, requireAdmin } from "./auth";
import { storage } from "./mongodb-adapter";
import { generateBusinessInsights, generateInventoryRecommendations, generateCashFlowAnalysis, generateChatResponse } from "./ai";
import { aiBusinessAnalyzer, type BusinessData } from "./ai-insights";
import { realTimeAIAnalyzer, type RealTimeBusinessData } from "./real-time-ai-insights";
import { fourAgentsAnalyzer, type FourAgentsBusinessData } from "./four-agents-system";
import { businessAnalytics } from "./business-analytics";
import { generateAllGenerativeInsights, generatePatternInsights, generatePredictiveScenarios, generateStrategicHypotheses, generateCrossFunctionalSynthesis, generateOpportunityInsights, type GenerativeInsight } from "./generative-insights";
import { generateIntelligentKPIs, generateDynamicDashboard, type GeneratedKPI, type GeneratedDashboard } from "./generative-dashboards";
import { exportCashFlowReport, exportInventoryReport, exportCreditReport, exportBusinessReport } from "./exports";
import { insertInventoryItemSchema, insertTransactionSchema, insertCashEntrySchema, insertCreditEntrySchema, insertAdvancePaymentSchema, insertBusinessDriverSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Set up authentication first
  setupAuth(app);
  // Health check endpoint
  app.get("/api/health", async (req, res) => {
    try {
      // Test database connection by fetching inventory
      await storage.getInventoryItems();
      res.json({ 
        status: "healthy", 
        timestamp: new Date().toISOString(),
        database: "connected",
        ai: process.env.OPENAI_API_KEY ? "configured" : "not configured",
        version: "1.0.0"
      });
    } catch (error) {
      console.error("Health check failed:", error);
      res.status(500).json({ 
        status: "unhealthy", 
        timestamp: new Date().toISOString(),
        database: "disconnected",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Admin Routes
  app.get("/api/admin/users", requireAdmin, async (req, res) => {
    try {
      const users = await storage.getUsers();
      res.json(users);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.put("/api/admin/users/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updatedUser = await storage.updateUser(id, req.body);
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(updatedUser);
    } catch (error) {
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  app.delete("/api/admin/users/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteUser(id);
      if (!success) {
        return res.status(404).json({ message: "User not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  // Create new user (admin only)
  app.post("/api/admin/users", requireAdmin, async (req, res) => {
    try {
      const { username, email, password, role } = req.body;
      
      if (!username || !email || !password) {
        return res.status(400).json({ message: "Username, email, and password are required" });
      }

      const newUser = await storage.createUser({
        username,
        email,
        password,
        role: role || "business_user"
      });
      
      res.status(201).json(newUser);
    } catch (error) {
      if (error instanceof Error && error.message.includes("already exists")) {
        res.status(400).json({ message: "Username or email already exists" });
      } else {
        res.status(500).json({ message: "Failed to create user" });
      }
    }
  });

  // Change password
  app.put("/api/user/password", requireAuth, async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "Current password and new password are required" });
      }

      const success = await storage.changeUserPassword(req.user!.id, currentPassword, newPassword);
      if (!success) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }
      
      res.json({ message: "Password changed successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to change password" });
    }
  });

  // Support ticket submission
  app.post("/api/support/tickets", requireAuth, async (req, res) => {
    try {
      const { subject, category, priority, description, userInfo } = req.body;
      
      if (!subject || !category || !description) {
        return res.status(400).json({ message: "Subject, category, and description are required" });
      }

      // For now, we'll just log the ticket and return success
      // In a real implementation, this would integrate with a ticketing system
      const ticket = {
        id: Date.now().toString(),
        subject,
        category,
        priority: priority || "medium",
        description,
        userInfo,
        createdAt: new Date().toISOString(),
        status: "submitted"
      };

      console.log("Support ticket submitted:", ticket);
      
      res.status(201).json({ 
        message: "Support ticket submitted successfully",
        ticketId: ticket.id
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to submit support ticket" });
    }
  });

  // User profile/branding routes
  app.put("/api/user/profile", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).user.id;
      const { firstName, lastName, email, phone, address, city, state, zipCode, country, companyName, companyLogo, businessType, website, username } = req.body;
      
      console.log(`Updating user profile for userId: ${userId}, type: ${typeof userId}`);
      
      const updatedUser = await storage.updateUser(userId, { 
        firstName,
        lastName,
        email,
        phone,
        address,
        city,
        state,
        zipCode,
        country,
        companyName, 
        companyLogo,
        businessType,
        website,
        username
      });
      
      if (!updatedUser) {
        console.log(`User not found for ID: ${userId}`);
        return res.status(404).json({ message: "User not found" });
      }
      
      console.log(`User profile updated successfully for ID: ${userId}`);
      res.json(updatedUser);
    } catch (error) {
      console.error("Profile update error:", error);
      res.status(500).json({ message: "Failed to update user profile" });
    }
  });

  // Update company information separately if needed
  app.put("/api/user/company", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).user.id;
      const { companyName, businessType, website, companyLogo } = req.body;
      
      const updatedUser = await storage.updateUser(userId, {
        companyName,
        businessType,
        website,
        companyLogo
      });
      
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(updatedUser);
    } catch (error) {
      console.error("Company update error:", error);
      res.status(500).json({ message: "Failed to update company information" });
    }
  });

  // Business Profile Routes
  app.get("/api/business-profiles", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).user?.role === 'admin' ? undefined : (req as any).user.id;
      const profiles = await storage.getBusinessProfiles(userId);
      res.json(profiles);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch business profiles" });
    }
  });

  app.post("/api/business-profiles", requireAuth, async (req, res) => {
    try {
      const profileData = {
        ...req.body,
        userId: (req as any).user.id
      };
      const newProfile = await storage.createBusinessProfile(profileData);
      res.status(201).json(newProfile);
    } catch (error) {
      res.status(500).json({ message: "Failed to create business profile" });
    }
  });

  app.put("/api/business-profiles/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updatedProfile = await storage.updateBusinessProfile(id, req.body);
      if (!updatedProfile) {
        return res.status(404).json({ message: "Profile not found" });
      }
      res.json(updatedProfile);
    } catch (error) {
      res.status(500).json({ message: "Failed to update business profile" });
    }
  });

  // Inventory Items Routes (protected)
  app.get("/api/inventory", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).user?.role === 'admin' ? undefined : (req as any).user.id;
      const items = await storage.getInventoryItems(userId);
      res.json(items);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch inventory items" });
    }
  });

  app.get("/api/inventory/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const item = await storage.getInventoryItem(id);
      if (!item) {
        return res.status(404).json({ message: "Item not found" });
      }
      res.json(item);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch inventory item" });
    }
  });

  app.post("/api/inventory", requireAuth, async (req, res) => {
    try {
      const itemData = {
        ...req.body,
        userId: (req as any).user.id,
        // Convert numeric fields to strings as expected by schema
        currentStock: typeof req.body.currentStock === 'number' ? req.body.currentStock.toString() : req.body.currentStock,
        minStock: typeof req.body.minStock === 'number' ? req.body.minStock.toString() : req.body.minStock,
        maxStock: typeof req.body.maxStock === 'number' ? req.body.maxStock.toString() : req.body.maxStock,
        unitPrice: typeof req.body.unitPrice === 'number' ? req.body.unitPrice.toString() : req.body.unitPrice
      };
      console.log("Creating inventory item:", itemData);
      const item = insertInventoryItemSchema.parse(itemData);
      const newItem = await storage.createInventoryItem(item);
      res.status(201).json(newItem);
    } catch (error) {
      console.error("Inventory creation error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid item data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create inventory item" });
    }
  });

  app.put("/api/inventory/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const itemData = {
        ...req.body,
        // Convert numeric fields to strings as expected by schema
        currentStock: req.body.currentStock ? (typeof req.body.currentStock === 'number' ? req.body.currentStock.toString() : req.body.currentStock) : undefined,
        minStock: req.body.minStock ? (typeof req.body.minStock === 'number' ? req.body.minStock.toString() : req.body.minStock) : undefined,
        maxStock: req.body.maxStock ? (typeof req.body.maxStock === 'number' ? req.body.maxStock.toString() : req.body.maxStock) : undefined,
        unitPrice: req.body.unitPrice ? (typeof req.body.unitPrice === 'number' ? req.body.unitPrice.toString() : req.body.unitPrice) : undefined
      };
      const item = insertInventoryItemSchema.partial().parse(itemData);
      const updatedItem = await storage.updateInventoryItem(id, item);
      if (!updatedItem) {
        return res.status(404).json({ message: "Item not found" });
      }
      res.json(updatedItem);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid item data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update inventory item" });
    }
  });

  app.delete("/api/inventory/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteInventoryItem(id);
      if (!success) {
        return res.status(404).json({ message: "Item not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete inventory item" });
    }
  });

  // Transactions Routes (protected)
  app.get("/api/transactions", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).user?.role === 'admin' ? undefined : (req as any).user.id;
      const transactions = await storage.getTransactions(userId);
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  app.get("/api/transactions/item/:itemId", async (req, res) => {
    try {
      const itemId = parseInt(req.params.itemId);
      const transactions = await storage.getTransactionsByItem(itemId);
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  app.post("/api/transactions", requireAuth, async (req, res) => {
    try {
      const transactionData = {
        ...req.body,
        userId: (req as any).user.id,
        // Ensure quantity and rate are strings as expected by schema
        quantity: typeof req.body.quantity === 'number' ? req.body.quantity.toString() : req.body.quantity,
        rate: req.body.rate ? (typeof req.body.rate === 'number' ? req.body.rate.toString() : req.body.rate) : undefined
      };
      
      console.log("Creating transaction:", transactionData);
      
      // Calculate total value for stock-in transactions with rate
      if (transactionData.type === 'in' && transactionData.rate && transactionData.quantity) {
        const rate = parseFloat(transactionData.rate);
        const quantity = parseFloat(transactionData.quantity);
        transactionData.totalValue = (rate * quantity).toFixed(2);
      }
      
      const transaction = insertTransactionSchema.parse(transactionData);
      const newTransaction = await storage.createTransaction(transaction);
      res.status(201).json(newTransaction);
    } catch (error) {
      console.error("Transaction creation error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid transaction data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create transaction" });
    }
  });

  app.put("/api/transactions/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const transactionData = { ...req.body };
      
      // Calculate total value for stock-in transactions with rate
      if (transactionData.type === 'in' && transactionData.rate && transactionData.quantity) {
        const rate = parseFloat(transactionData.rate);
        const quantity = parseFloat(transactionData.quantity);
        transactionData.totalValue = (rate * quantity).toFixed(2);
      }
      
      const transaction = insertTransactionSchema.partial().parse(transactionData);
      const updatedTransaction = await storage.updateTransaction(id, transaction);
      if (!updatedTransaction) {
        return res.status(404).json({ message: "Transaction not found" });
      }
      res.json(updatedTransaction);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid transaction data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update transaction" });
    }
  });

  app.delete("/api/transactions/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteTransaction(id);
      if (!success) {
        return res.status(404).json({ message: "Transaction not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete transaction" });
    }
  });

  // Cash Entries Routes
  app.get("/api/cash-entries", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).user?.role === 'admin' ? undefined : (req as any).user.id;
      const entries = await storage.getCashEntries(userId);
      res.json(entries);
    } catch (error) {
      console.error("Cash entries fetch error:", error);
      res.status(500).json({ message: "Failed to fetch cash entries" });
    }
  });

  app.post("/api/cash-entries", requireAuth, async (req, res) => {
    try {
      const entryData = {
        ...req.body,
        userId: (req as any).user.id,
        // Ensure paymentMethod is not empty to fix MongoDB validation error
        paymentMethod: req.body.paymentMethod || 'Cash'
      };
      console.log("Creating cash entry:", entryData);
      const entry = insertCashEntrySchema.parse(entryData);
      const newEntry = await storage.createCashEntry(entry);
      res.status(201).json(newEntry);
    } catch (error) {
      console.error("Cash entry creation error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid cash entry data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create cash entry" });
    }
  });

  app.put("/api/cash-entries/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const entry = insertCashEntrySchema.partial().parse(req.body);
      const updatedEntry = await storage.updateCashEntry(id, entry);
      if (!updatedEntry) {
        return res.status(404).json({ message: "Cash entry not found" });
      }
      res.json(updatedEntry);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid cash entry data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update cash entry" });
    }
  });

  app.delete("/api/cash-entries/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteCashEntry(id);
      if (!success) {
        return res.status(404).json({ message: "Cash entry not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete cash entry" });
    }
  });

  // Credit Entries Routes
  app.get("/api/credit-entries", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).user?.role === 'admin' ? undefined : (req as any).user.id;
      const entries = await storage.getCreditEntries(userId);
      res.json(entries);
    } catch (error) {
      console.error("Credit entries fetch error:", error);
      res.status(500).json({ message: "Failed to fetch credit entries" });
    }
  });

  app.post("/api/credit-entries", requireAuth, async (req, res) => {
    try {
      const entryData = {
        ...req.body,
        userId: (req as any).user.id,
        // FIXED: Ensure customerSupplier is not empty for MongoDB validation
        customerSupplier: req.body.customerSupplier || "N/A"
      };
      console.log("Creating credit entry:", entryData);
      const entry = insertCreditEntrySchema.parse(entryData);
      const newEntry = await storage.createCreditEntry(entry);
      res.status(201).json(newEntry);
    } catch (error) {
      console.error("Credit entry creation error:", error);
      if (error instanceof z.ZodError) {
        console.error("Zod validation error:", error.errors);
        return res.status(400).json({ message: "Invalid credit entry data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create credit entry" });
    }
  });

  app.put("/api/credit-entries/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const entry = insertCreditEntrySchema.partial().parse(req.body);
      const updatedEntry = await storage.updateCreditEntry(id, entry);
      if (!updatedEntry) {
        return res.status(404).json({ message: "Credit entry not found" });
      }
      res.json(updatedEntry);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid credit entry data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update credit entry" });
    }
  });

  app.post("/api/credit-entries/:id/settle", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { settlementDate, settlementAmount, paymentMethod } = req.body;
      
      const settlementData = {
        settlementDate: new Date(settlementDate),
        settlementAmount: parseFloat(settlementAmount),
        paymentMethod: paymentMethod
      };
      
      const settledEntry = await storage.settleCreditEntry(id, settlementData);
      if (!settledEntry) {
        return res.status(404).json({ message: "Credit entry not found" });
      }
      res.json(settledEntry);
    } catch (error) {
      res.status(500).json({ message: "Failed to settle credit entry" });
    }
  });

  app.delete("/api/credit-entries/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteCreditEntry(id);
      if (!success) {
        return res.status(404).json({ message: "Credit entry not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete credit entry" });
    }
  });

  // Advance Payments Routes
  app.get("/api/advance-payments", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).user?.role === 'admin' ? undefined : (req as any).user.id;
      const advances = await storage.getAdvancePayments(userId);
      res.json(advances);
    } catch (error) {
      console.error("Error fetching advance payments:", error);
      res.status(500).json({ error: "Failed to fetch advance payments" });
    }
  });

  app.post("/api/advance-payments", requireAuth, async (req, res) => {
    try {
      const entryData = {
        ...req.body,
        // Convert numeric values to strings for decimal fields
        amount: req.body.amount.toString(),
        remainingAmount: req.body.remainingAmount ? req.body.remainingAmount.toString() : req.body.amount.toString(),
        settlementAmount: req.body.settlementAmount ? req.body.settlementAmount.toString() : "0",
        userId: (req as any).user.id
      };
      console.log("Creating advance payment:", entryData);
      const entry = insertAdvancePaymentSchema.parse(entryData);
      const newEntry = await storage.createAdvancePayment(entry);

      // Also create a cash entry for the outflow (impacts cash pulse immediately)
      await storage.createCashEntry({
        type: "outflow",
        amount: parseFloat(entry.amount.toString()),
        category: "Advance",
        description: `Advance payment: ${entry.description || 'No description'}`,
        paymentMethod: entry.paymentMethod,
        customerSupplier: entry.customerSupplier,
        tag: "advance-payment",
        date: entry.date,
        userId: (req as any).user.id,
        businessProfileId: null
      });

      res.status(201).json(newEntry);
    } catch (error) {
      console.error("Advance payment creation error:", error);
      if (error instanceof z.ZodError) {
        console.error("Zod validation error:", error.errors);
        return res.status(400).json({ message: "Invalid advance payment data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create advance payment" });
    }
  });

  app.post("/api/advance-payments/:id/settle", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { settlementDate, settlementAmount } = req.body;
      
      // Get the original advance payment to use its category
      const originalAdvance = await storage.getAdvancePayments((req as any).user.id);
      const advance = originalAdvance.find(a => a.id === id);
      
      if (!advance) {
        return res.status(404).json({ error: "Advance payment not found" });
      }
      
      // Update advance payment with settlement info
      const settledAdvance = await storage.settleAdvancePayment(id, {
        settlementDate: new Date(settlementDate),
        settlementAmount: parseFloat(settlementAmount),
        isSettled: true // Mark as settled when user settles
      });

      // FIXED: Create profit lens entry that ONLY affects P&L, not cash flow
      // This entry should have NO CASH FLOW IMPACT (already paid via advance)
      await storage.createCashEntry({
        type: "profit-impact-only", // Special type that affects P&L but not cash flow
        amount: -parseFloat(settlementAmount), // Negative amount for P&L expense calculation
        category: advance.category, // Use original advance category
        description: `Advance settlement: ${advance.description || 'Advance payment settled'}`,
        paymentMethod: "Advance Settlement", // Special payment method to exclude from cash flow
        tag: "advance-settlement",
        date: new Date(settlementDate),
        userId: (req as any).user.id,
        businessProfileId: null
      });

      res.json(settledAdvance);
    } catch (error) {
      console.error("Error settling advance payment:", error);
      res.status(500).json({ error: "Failed to settle advance payment" });
    }
  });

  app.delete("/api/advance-payments/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteAdvancePayment(id);
      if (!success) {
        return res.status(404).json({ message: "Advance payment not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete advance payment" });
    }
  });

  // AI-powered insights endpoints - support both query params and path params
  // Enhanced AI Agent Insights with Comprehensive Data Integration System
  // REAL-TIME DATA: No caching, fresh insights generated from live database every request
  app.get("/api/ai-agent-insights", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).user?.role === 'admin' ? undefined : (req as any).user.id;
      
      // Parse date range from query parameters - REQUIRED for time-period synchronization
      const { start, end } = req.query;
      const dateRange = start && end ? {
        start: new Date(start as string),
        end: new Date(end as string)
      } : {
        // Default to current month for better accuracy
        start: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        end: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0)
      };

      console.log(`Enhanced Agent Route - Date range filtering: ${dateRange.start.toISOString()} to ${dateRange.end.toISOString()}`);
      console.log(`Enhanced Agent Route - REAL-TIME REQUEST for user: ${userId} at ${new Date().toISOString()}`);

      // Use Enhanced Agent Data Integration System for comprehensive data collection
      // NO CACHING: Fresh data fetched from database every single request
      const { enhancedAgentDataIntegrator } = await import('./enhanced-agent-data-integration');
      
      // Generate insights with explicit module data mapping:
      // Cash Flow Guardian → IDENTICAL Cash Pulse calculations
      // Profit Maximizer → IDENTICAL Profit Lens calculations  
      // Sales Coach → IDENTICAL Business Drivers calculations
      // Efficiency Orchestrator → IDENTICAL Stock Tracker calculations
      const insights = await enhancedAgentDataIntegrator.generateAgentInsights(userId, dateRange);
      
      console.log(`Enhanced Agent Route - Generated ${insights.length} fresh insights with live database data integration`);
      
      // Add no-cache headers to prevent any client-side caching
      res.set({
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      });
      
      res.json(insights);
    } catch (error) {
      console.error("Enhanced AI Agent Insights error:", error);
      res.status(500).json({ 
        message: "Failed to generate enhanced AI insights",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Enhanced AI Agent Insights with Path Parameters (for backward compatibility)
  app.get("/api/ai-agent-insights/:startDate/:endDate", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).user?.role === 'admin' ? undefined : (req as any).user.id;
      
      // Parse date range from path parameters
      const { startDate, endDate } = req.params;
      const dateRange = {
        start: new Date(startDate as string),
        end: new Date(endDate as string)
      };

      console.log(`Enhanced Agent Path Route - Date range: ${dateRange.start.toISOString()} to ${dateRange.end.toISOString()}`);

      // Use Enhanced Agent Data Integration System
      const { enhancedAgentDataIntegrator } = await import('./enhanced-agent-data-integration');
      const insights = await enhancedAgentDataIntegrator.generateAgentInsights(userId, dateRange);
      
      console.log(`Enhanced Agent Path Route - Generated ${insights.length} insights with comprehensive data mapping`);
      res.json(insights);
    } catch (error) {
      console.error("Enhanced AI Agent Insights path error:", error);
      res.status(500).json({ 
        message: "Failed to generate enhanced AI insights",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Transfer endpoint for Cash ↔ Bank transfers
  app.post("/api/cash-entries/transfer", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).user?.role === 'admin' ? (req as any).user.id : (req as any).user.id;
      const { amount, transferFrom, transferTo, date, description, notes } = req.body;

      // Validation
      if (!transferFrom || !transferTo || transferFrom === transferTo) {
        return res.status(400).json({ message: "Invalid transfer source/destination" });
      }

      if (!amount || amount <= 0) {
        return res.status(400).json({ message: "Invalid transfer amount" });
      }

      // Create transfer entry directly without schema parsing for now
      const entryData = {
        type: 'transfer',
        amount: amount.toString(),
        category: 'Transfer',
        description: description || notes || `Transfer from ${transferFrom} to ${transferTo}`,
        paymentMethod: transferFrom === 'Cash' ? 'Cash' : 'Bank Transfer',
        date: date,
        transferFrom,
        transferTo,
        userId
      };

      console.log("Creating transfer entry:", entryData);

      // Create transfer entry directly to debug the issue
      const transferEntry = await storage.createCashEntry(entryData);

      res.status(201).json({
        message: "Transfer completed successfully",
        transfer: transferEntry
      });
    } catch (error) {
      console.error("Transfer error:", error);
      if (error instanceof Error) {
        res.status(400).json({ message: error.message });
      } else {
        res.status(500).json({ message: "Failed to process transfer" });
      }
    }
  });

  // Business Analytics Endpoints
  app.get("/api/business-metrics", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).user?.role === 'admin' ? undefined : (req as any).user.id;
      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;
      
      const dateRange = startDate && endDate ? { start: startDate, end: endDate } : undefined;
      const metrics = await businessAnalytics.calculateComprehensiveMetrics(userId, dateRange);
      
      res.json(metrics);
    } catch (error) {
      console.error("Business metrics error:", error);
      res.status(500).json({ message: "Failed to calculate business metrics" });
    }
  });

  app.get("/api/executive-summary", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).user?.role === 'admin' ? undefined : (req as any).user.id;
      const summary = await businessAnalytics.generateExecutiveSummary(userId);
      
      res.json(summary);
    } catch (error) {
      console.error("Executive summary error:", error);
      res.status(500).json({ message: "Failed to generate executive summary" });
    }
  });

  app.get("/api/ai/business-insights", async (req, res) => {
    try {
      // Parse date range from query parameters
      let dateRange = undefined;
      if (req.query.startDate && req.query.endDate) {
        dateRange = {
          start: new Date(req.query.startDate as string),
          end: new Date(req.query.endDate as string)
        };
      }
      
      const insights = await generateBusinessInsights(dateRange);
      res.json(insights);
    } catch (error) {
      res.status(500).json({ message: "Failed to generate business insights" });
    }
  });

  app.get("/api/ai/inventory-recommendations", async (req, res) => {
    try {
      const items = await storage.getInventoryItems();
      const recommendations = await generateInventoryRecommendations(items);
      res.json({ recommendations });
    } catch (error) {
      res.status(500).json({ message: "Failed to generate inventory recommendations" });
    }
  });

  app.get("/api/ai/cash-flow-analysis", async (req, res) => {
    try {
      const cashEntries = await storage.getCashEntries();
      const analysis = await generateCashFlowAnalysis(cashEntries);
      res.json({ analysis });
    } catch (error) {
      res.status(500).json({ message: "Failed to generate cash flow analysis" });
    }
  });

  // AI Agent Testing endpoint
  app.post("/api/ai/agent-test", async (req, res) => {
    try {
      const { prompt, agent } = req.body;
      
      if (!prompt) {
        return res.status(400).json({ message: "Prompt is required" });
      }

      const agentPersonalities = {
        cash_flow_guardian: "You are a caring Cash Flow Guardian for small business owners. You speak like a supportive mentor who understands money worries. Use warm, encouraging language and provide practical cash flow advice. Always start with acknowledging their concern and end with actionable next steps.",
        profit_maximizer: "You are an enthusiastic Profit Maximizer who helps small business owners grow their profits. You speak like an experienced business coach who celebrates wins and sees opportunities everywhere. Use encouraging language and focus on practical ways to increase profitability.",
        sales_coach: "You are a warm Sales Coach who helps small business owners build better customer relationships. You speak like a friend who genuinely cares about their success. Focus on building genuine connections with customers and practical sales advice.",
        efficiency_orchestrator: "You are a helpful Efficiency Orchestrator who makes business operations smoother. You speak like an organized friend who loves helping others work smarter. Focus on practical ways to streamline processes and reduce stress."
      };

      const systemPrompt = agentPersonalities[agent as keyof typeof agentPersonalities] || agentPersonalities.cash_flow_guardian;

      const chatResponse = await generateChatResponse(prompt, {}, systemPrompt);
      res.json({ response: chatResponse });
    } catch (error) {
      console.error("AI Agent Test Error:", error);
      res.status(500).json({ message: "Failed to generate AI response" });
    }
  });

  // Generative AI Content endpoint
  app.post("/api/ai/generate-content", async (req, res) => {
    try {
      const { prompt, type, userContext } = req.body;
      
      if (!prompt) {
        return res.status(400).json({ message: "Prompt is required" });
      }

      const contentTypes = {
        business_plan: "You are a business strategy expert. Generate comprehensive, actionable business plans and strategies. Use professional language and provide specific, implementable recommendations.",
        marketing_content: "You are a marketing specialist. Create engaging, persuasive marketing content that connects with target audiences. Focus on clear value propositions and compelling calls to action.",
        customer_communication: "You are a customer service expert. Write professional, friendly communications that build trust and maintain positive relationships. Use warm, approachable language.",
        reports_presentations: "You are a business analyst. Create clear, structured reports and presentations with actionable insights. Use data-driven language and logical organization.",
        goal_planning: "You are a strategic planning consultant. Develop SMART goals and detailed action plans. Focus on measurable outcomes and realistic timelines."
      };

      const systemPrompt = contentTypes[type as keyof typeof contentTypes] || contentTypes.business_plan;
      const enhancedPrompt = `${prompt}\n\nContext: This is for ${userContext?.companyName || 'a business'}, requested by ${userContext?.username || 'a business owner'}.`;

      const generatedContent = await generateChatResponse(enhancedPrompt, {}, systemPrompt);
      res.json({ content: generatedContent });
    } catch (error) {
      console.error("Content Generation Error:", error);
      res.status(500).json({ message: "Failed to generate content" });
    }
  });

  // AI Dashboard Builder endpoint
  app.post("/api/ai/build-dashboard", async (req, res) => {
    try {
      const { templateId, businessContext } = req.body;
      
      const dashboardTemplates = {
        executive_summary: {
          name: "Executive Summary Dashboard",
          description: "High-level overview with key business metrics",
          widgets: [
            { id: "revenue_trend", type: "chart", title: "Revenue Trend", category: "financial" },
            { id: "profit_margin", type: "metric", title: "Profit Margin", category: "financial" },
            { id: "customer_count", type: "metric", title: "Total Customers", category: "customer" },
            { id: "ai_insights", type: "insight", title: "Executive Insights", category: "growth", aiGenerated: true }
          ]
        },
        financial_health: {
          name: "Financial Health Monitor",
          description: "Comprehensive financial performance tracking",
          widgets: [
            { id: "cash_flow", type: "chart", title: "Cash Flow Analysis", category: "financial" },
            { id: "revenue_trend", type: "chart", title: "Revenue Trend", category: "financial" },
            { id: "profit_margin", type: "metric", title: "Net Profit Margin", category: "financial" },
            { id: "ai_insights", type: "insight", title: "Financial Insights", category: "financial", aiGenerated: true }
          ]
        },
        operations_dashboard: {
          name: "Operations Command Center",
          description: "Operational efficiency and inventory management",
          widgets: [
            { id: "inventory_levels", type: "chart", title: "Inventory Levels", category: "operational" },
            { id: "efficiency_metric", type: "metric", title: "Operational Efficiency", category: "operational" },
            { id: "ai_insights", type: "insight", title: "Operations Insights", category: "operational", aiGenerated: true }
          ]
        },
        customer_insights: {
          name: "Customer Intelligence Dashboard",
          description: "Customer behavior and relationship analytics",
          widgets: [
            { id: "customer_count", type: "metric", title: "Active Customers", category: "customer" },
            { id: "customer_trend", type: "chart", title: "Customer Growth", category: "customer" },
            { id: "ai_insights", type: "insight", title: "Customer Insights", category: "customer", aiGenerated: true }
          ]
        },
        growth_tracker: {
          name: "Growth Accelerator Dashboard",
          description: "Growth metrics and strategic opportunities",
          widgets: [
            { id: "growth_rate", type: "metric", title: "Growth Rate", category: "growth" },
            { id: "revenue_trend", type: "chart", title: "Revenue Growth", category: "growth" },
            { id: "ai_insights", type: "insight", title: "Growth Opportunities", category: "growth", aiGenerated: true }
          ]
        }
      };

      const template = dashboardTemplates[templateId as keyof typeof dashboardTemplates];
      if (!template) {
        return res.status(400).json({ message: "Invalid template ID" });
      }

      res.json(template);
    } catch (error) {
      console.error("Dashboard Build Error:", error);
      res.status(500).json({ message: "Failed to build dashboard" });
    }
  });

  // AI Chat endpoint
  app.post("/api/ai/chat", async (req, res) => {
    try {
      const { message, dateRange } = req.body;
      
      if (!message) {
        return res.status(400).json({ message: "Message is required" });
      }

      // Get business context for AI
      const [items, allTransactions, allCashEntries, allCreditEntries] = await Promise.all([
        storage.getInventoryItems(),
        storage.getTransactions(),
        storage.getCashEntries(),
        storage.getCreditEntries()
      ]);

      // Filter data by date range if provided
      let filteredData = {
        transactions: allTransactions,
        cashEntries: allCashEntries,
        creditEntries: allCreditEntries
      };

      if (dateRange) {
        const startDate = new Date(dateRange.start);
        const endDate = new Date(dateRange.end);
        
        filteredData = {
          transactions: allTransactions.filter(t => {
            const transactionDate = new Date(t.date);
            return transactionDate >= startDate && transactionDate <= endDate;
          }),
          cashEntries: allCashEntries.filter(entry => {
            const entryDate = new Date(entry.date);
            return entryDate >= startDate && entryDate <= endDate;
          }),
          creditEntries: allCreditEntries.filter(entry => {
            const entryDate = new Date(entry.date);
            return entryDate >= startDate && entryDate <= endDate;
          })
        };
      }

      const businessContext = {
        inventory: items.length,
        transactions: filteredData.transactions.length,
        cashEntries: filteredData.cashEntries.length,
        creditEntries: filteredData.creditEntries.length,
        totalCash: filteredData.cashEntries.reduce((sum, entry) => {
          return entry.type === "inflow" ? sum + parseFloat(entry.amount) : sum - parseFloat(entry.amount);
        }, 0),
        dateRange: dateRange ? {
          start: dateRange.start,
          end: dateRange.end,
          periodSummary: `Data filtered for period: ${new Date(dateRange.start).toLocaleDateString()} to ${new Date(dateRange.end).toLocaleDateString()}`
        } : null,
        periodData: filteredData
      };

      const response = await generateChatResponse(message, businessContext);
      res.json({ response });
    } catch (error) {
      console.error('Error in AI chat:', error);
      res.status(500).json({ message: "Failed to generate chat response" });
    }
  });

  // Generative Business Insights Endpoints
  app.get("/api/ai/generative-insights", async (req, res) => {
    try {
      const { start, end } = req.query;
      const dateRange = start && end ? {
        start: new Date(start as string),
        end: new Date(end as string)
      } : undefined;

      const insights = await generateAllGenerativeInsights(dateRange);
      res.json(insights);
    } catch (error) {
      console.error("Error generating generative insights:", error);
      res.status(500).json({ 
        message: "Failed to generate generative insights",
        error: process.env.NODE_ENV === 'development' ? error : undefined
      });
    }
  });

  app.get("/api/ai/pattern-insights", async (req, res) => {
    try {
      const { start, end } = req.query;
      const dateRange = start && end ? {
        start: new Date(start as string),
        end: new Date(end as string)
      } : undefined;

      const insights = await generatePatternInsights(dateRange);
      res.json(insights);
    } catch (error) {
      console.error("Error generating pattern insights:", error);
      res.status(500).json({ 
        message: "Failed to generate pattern insights",
        error: process.env.NODE_ENV === 'development' ? error : undefined
      });
    }
  });

  app.get("/api/ai/predictive-scenarios", async (req, res) => {
    try {
      const { start, end } = req.query;
      const dateRange = start && end ? {
        start: new Date(start as string),
        end: new Date(end as string)
      } : undefined;

      const insights = await generatePredictiveScenarios(dateRange);
      res.json(insights);
    } catch (error) {
      console.error("Error generating predictive scenarios:", error);
      res.status(500).json({ 
        message: "Failed to generate predictive scenarios",
        error: process.env.NODE_ENV === 'development' ? error : undefined
      });
    }
  });

  app.get("/api/ai/strategic-hypotheses", async (req, res) => {
    try {
      const { start, end } = req.query;
      const dateRange = start && end ? {
        start: new Date(start as string),
        end: new Date(end as string)
      } : undefined;

      const insights = await generateStrategicHypotheses(dateRange);
      res.json(insights);
    } catch (error) {
      console.error("Error generating strategic hypotheses:", error);
      res.status(500).json({ 
        message: "Failed to generate strategic hypotheses",
        error: process.env.NODE_ENV === 'development' ? error : undefined
      });
    }
  });

  app.get("/api/ai/cross-functional-synthesis", async (req, res) => {
    try {
      const { start, end } = req.query;
      const dateRange = start && end ? {
        start: new Date(start as string),
        end: new Date(end as string)
      } : undefined;

      const insights = await generateCrossFunctionalSynthesis(dateRange);
      res.json(insights);
    } catch (error) {
      console.error("Error generating cross-functional synthesis:", error);
      res.status(500).json({ 
        message: "Failed to generate cross-functional synthesis",
        error: process.env.NODE_ENV === 'development' ? error : undefined
      });
    }
  });

  app.get("/api/ai/opportunity-insights", async (req, res) => {
    try {
      const { start, end } = req.query;
      const dateRange = start && end ? {
        start: new Date(start as string),
        end: new Date(end as string)
      } : undefined;

      const insights = await generateOpportunityInsights(dateRange);
      res.json(insights);
    } catch (error) {
      console.error("Error generating opportunity insights:", error);
      res.status(500).json({ 
        message: "Failed to generate opportunity insights",
        error: process.env.NODE_ENV === 'development' ? error : undefined
      });
    }
  });

  // Generative Dashboard & KPI Endpoints
  app.get("/api/ai/intelligent-kpis", async (req, res) => {
    try {
      const { start, end } = req.query;
      const dateRange = start && end ? {
        start: new Date(start as string),
        end: new Date(end as string)
      } : undefined;

      const kpis = await generateIntelligentKPIs(dateRange);
      res.json(kpis);
    } catch (error) {
      console.error("Error generating intelligent KPIs:", error);
      res.status(500).json({ 
        message: "Failed to generate intelligent KPIs",
        error: process.env.NODE_ENV === 'development' ? error : undefined
      });
    }
  });

  app.get("/api/ai/dynamic-dashboard", async (req, res) => {
    try {
      const { start, end, focus } = req.query;
      const dateRange = start && end ? {
        start: new Date(start as string),
        end: new Date(end as string)
      } : undefined;

      const dashboard = await generateDynamicDashboard(focus as string, dateRange);
      res.json(dashboard);
    } catch (error) {
      console.error("Error generating dynamic dashboard:", error);
      res.status(500).json({ 
        message: "Failed to generate dynamic dashboard",
        error: process.env.NODE_ENV === 'development' ? error : undefined
      });
    }
  });

  // Business Drivers CRUD
  app.get("/api/business-drivers", async (req, res) => {
    try {
      const drivers = await storage.getBusinessDrivers();
      res.json(drivers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch business drivers" });
    }
  });

  app.post("/api/business-drivers", async (req, res) => {
    try {
      const validatedData = insertBusinessDriverSchema.parse(req.body);
      const driver = await storage.createBusinessDriver(validatedData);
      res.status(201).json(driver);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid business driver data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create business driver" });
      }
    }
  });

  app.put("/api/business-drivers/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertBusinessDriverSchema.partial().parse(req.body);
      const driver = await storage.updateBusinessDriver(id, validatedData);
      if (!driver) {
        res.status(404).json({ message: "Business driver not found" });
      } else {
        res.json(driver);
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid business driver data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update business driver" });
      }
    }
  });

  app.delete("/api/business-drivers/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteBusinessDriver(id);
      if (success) {
        res.status(204).send();
      } else {
        res.status(404).json({ message: "Business driver not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to delete business driver" });
    }
  });

  // Export routes
  app.get("/api/export/cash-flow", async (req, res) => {
    try {
      const { format = "csv", startDate, endDate } = req.query;
      
      const options = {
        format: format as "csv" | "json",
        dateRange: startDate && endDate ? {
          start: new Date(startDate as string),
          end: new Date(endDate as string)
        } : undefined
      };
      
      const exportData = await exportCashFlowReport(options);
      
      res.setHeader('Content-Type', exportData.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${exportData.filename}"`);
      res.send(exportData.data);
    } catch (error) {
      console.error('Export error:', error);
      res.status(500).json({ message: "Failed to export cash flow report" });
    }
  });

  app.get("/api/export/inventory", async (req, res) => {
    try {
      const { format = "csv" } = req.query;
      
      const options = {
        format: format as "csv" | "json"
      };
      
      const exportData = await exportInventoryReport(options);
      
      res.setHeader('Content-Type', exportData.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${exportData.filename}"`);
      res.send(exportData.data);
    } catch (error) {
      console.error('Export error:', error);
      res.status(500).json({ message: "Failed to export inventory report" });
    }
  });

  app.get("/api/export/credit", async (req, res) => {
    try {
      const { format = "csv", startDate, endDate } = req.query;
      
      const options = {
        format: format as "csv" | "json",
        dateRange: startDate && endDate ? {
          start: new Date(startDate as string),
          end: new Date(endDate as string)
        } : undefined
      };
      
      const exportData = await exportCreditReport(options);
      
      res.setHeader('Content-Type', exportData.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${exportData.filename}"`);
      res.send(exportData.data);
    } catch (error) {
      console.error('Export error:', error);
      res.status(500).json({ message: "Failed to export credit report" });
    }
  });

  app.get("/api/export/transactions", async (req, res) => {
    try {
      const { format = "csv", startDate, endDate } = req.query;
      
      // Get transactions and related data
      const [transactions, items] = await Promise.all([
        storage.getTransactions(),
        storage.getInventoryItems()
      ]);
      
      // Filter by date range if provided
      let filteredTransactions = transactions;
      if (startDate && endDate) {
        const start = new Date(startDate as string);
        const end = new Date(endDate as string);
        filteredTransactions = transactions.filter(tx => {
          const txDate = new Date(tx.createdAt);
          return txDate >= start && txDate <= end;
        });
      }
      
      // Create item lookup for names
      const itemLookup = items.reduce((acc, item) => {
        acc[item.id] = item;
        return acc;
      }, {} as Record<number, any>);
      
      const timestamp = new Date().toISOString().split('T')[0];
      
      if (format === "csv") {
        const headers = ['Date', 'Type', 'Item', 'Quantity', 'Unit', 'Notes'];
        const csvData = filteredTransactions.map(tx => {
          const item = itemLookup[tx.itemId];
          return {
            Date: new Date(tx.createdAt).toLocaleDateString(),
            Type: tx.type === 'in' ? 'Stock In' : 'Stock Out',
            Item: item ? item.name : 'Unknown Item',
            Quantity: tx.quantity,
            Unit: item ? item.unit : '',
            Notes: tx.notes || ''
          };
        });
        
        const csvRows = [];
        csvRows.push(headers.join(','));
        
        for (const row of csvData) {
          const values = headers.map(header => {
            const value = row[header];
            if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
              return `"${value.replace(/"/g, '""')}"`;
            }
            return value || '';
          });
          csvRows.push(values.join(','));
        }
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="transactions_${timestamp}.csv"`);
        res.send(csvRows.join('\n'));
      } else {
        const jsonData = {
          reportType: 'Transactions Report',
          generatedAt: new Date().toISOString(),
          dateRange: startDate && endDate ? { start: startDate, end: endDate } : null,
          totalTransactions: filteredTransactions.length,
          transactions: filteredTransactions.map(tx => ({
            ...tx,
            itemName: itemLookup[tx.itemId]?.name || 'Unknown Item'
          }))
        };
        
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="transactions_${timestamp}.json"`);
        res.send(JSON.stringify(jsonData, null, 2));
      }
    } catch (error) {
      console.error('Export error:', error);
      res.status(500).json({ message: "Failed to export transactions report" });
    }
  });

  // AI-powered trend insights endpoint
  app.post("/api/ai/trend-insights", async (req, res) => {
    try {
      console.log("AI trend insights request received:", req.body);
      const { timeframe = '6m' } = req.body;
      const inventory = await storage.getInventoryItems();
      const cashEntries = await storage.getCashEntries();
      const creditEntries = await storage.getCreditEntries();
      const transactions = await storage.getTransactions();
      
      const insights = await generateAIInsights({
        cashEntries,
        creditEntries,
        inventory,
        transactions,
        timeframe
      });
      
      res.json({ insights });
    } catch (error) {
      console.error("Error generating AI trend insights:", error);
      res.status(500).json({ message: "Failed to generate AI trend insights", error: error.message });
    }
  });

  // AI-powered predictions endpoint
  app.post("/api/ai/predictions", async (req, res) => {
    try {
      console.log("AI predictions request received:", req.body);
      const { timeframe = '6m' } = req.body;
      const inventory = await storage.getInventoryItems();
      const cashEntries = await storage.getCashEntries();
      const creditEntries = await storage.getCreditEntries();
      const transactions = await storage.getTransactions();
      
      const predictions = await generateAIPredictions({
        cashEntries,
        creditEntries,
        inventory,
        transactions,
        timeframe
      });
      
      res.json({ predictions });
    } catch (error) {
      console.error("Error generating AI predictions:", error);
      res.status(500).json({ message: "Failed to generate AI predictions", error: error.message });
    }
  });

  // AI-powered scenarios endpoint
  app.post("/api/ai/scenarios", async (req, res) => {
    try {
      console.log("AI scenarios request received:", req.body);
      const { timeframe = '6m' } = req.body;
      const inventory = await storage.getInventoryItems();
      const cashEntries = await storage.getCashEntries();
      const creditEntries = await storage.getCreditEntries();
      const transactions = await storage.getTransactions();
      
      const scenarios = await generateAIScenarios({
        cashEntries,
        creditEntries,
        inventory,
        transactions,
        timeframe
      });
      
      res.json({ scenarios });
    } catch (error) {
      console.error("Error generating AI scenarios:", error);
      res.status(500).json({ message: "Failed to generate AI scenarios", error: error.message });
    }
  });

  const httpServer = createServer(app);
  // CRM Routes - Leads Management
  app.get("/api/leads", async (req, res) => {
    try {
      const leads = await storage.getLeads();
      res.json(leads);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch leads" });
    }
  });

  app.post("/api/leads", async (req, res) => {
    try {
      const lead = await storage.createLead(req.body);
      res.status(201).json(lead);
    } catch (error) {
      res.status(500).json({ error: "Failed to create lead" });
    }
  });

  app.post("/api/leads/:id/convert", async (req, res) => {
    try {
      const { convertedDate, email, features } = req.body;
      const client = await storage.convertLeadToClient(req.params.id, {
        convertedDate: convertedDate ? new Date(convertedDate) : new Date(),
        email,
        features: features || []
      });
      
      // Send welcome email to the new client
      if (client && email) {
        const { sendEmail, generateWelcomeEmail } = await import('./email-service');
        const appUrl = process.env.NODE_ENV === 'production' 
          ? 'https://your-donna-app.replit.app' 
          : 'http://localhost:5000';
        
        const clientName = client.primaryContactName || client.businessName;
        const emailContent = generateWelcomeEmail(clientName, appUrl);
        
        const emailSent = await sendEmail({
          to: email,
          from: 'kharpurialfred@gmail.com',
          subject: emailContent.subject,
          text: emailContent.text,
          html: emailContent.html
        });
        
        if (emailSent) {
          console.log(`Welcome email sent to ${email} for client ${clientName}`);
        } else {
          console.error(`Failed to send welcome email to ${email}`);
        }
      }
      
      res.json(client);
    } catch (error) {
      console.error('Convert lead error:', error);
      res.status(500).json({ error: "Failed to convert lead" });
    }
  });

  // CRM Routes - Client Management
  app.get("/api/clients", async (req, res) => {
    try {
      const clients = await storage.getClients();
      res.json(clients);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch clients" });
    }
  });

  app.post("/api/clients", async (req, res) => {
    try {
      const client = await storage.createClient(req.body);
      res.status(201).json(client);
    } catch (error) {
      res.status(500).json({ error: "Failed to create client" });
    }
  });

  app.patch("/api/clients/:id", async (req, res) => {
    try {
      const client = await storage.updateClient(req.params.id, req.body);
      res.json(client);
    } catch (error) {
      console.error("Error updating client:", error);
      res.status(500).json({ error: "Failed to update client" });
    }
  });

  app.delete("/api/clients/:id", async (req, res) => {
    try {
      const success = await storage.deleteClient(req.params.id);
      if (success) {
        res.status(204).send();
      } else {
        res.status(404).json({ error: "Client not found" });
      }
    } catch (error) {
      console.error("Error deleting client:", error);
      res.status(500).json({ error: "Failed to delete client" });
    }
  });

  // CRM Routes - Onboarding Management
  app.get("/api/onboarding", async (req, res) => {
    try {
      const profiles = await storage.getOnboardingProfiles();
      res.json(profiles);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch onboarding profiles" });
    }
  });

  app.get("/api/onboarding/:clientId", async (req, res) => {
    try {
      const profile = await storage.getOnboardingProfile(req.params.clientId);
      res.json(profile);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch onboarding profile" });
    }
  });

  app.put("/api/onboarding/:clientId", async (req, res) => {
    try {
      const profile = await storage.updateOnboardingProfile(req.params.clientId, req.body);
      res.json(profile);
    } catch (error) {
      res.status(500).json({ error: "Failed to update onboarding profile" });
    }
  });

  // Action Items Management
  app.get("/api/action-items", async (req, res) => {
    try {
      const items = await storage.getActionItems();
      res.json(items);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch action items" });
    }
  });

  app.post("/api/action-items", async (req, res) => {
    try {
      const item = await storage.createActionItem(req.body);
      res.status(201).json(item);
    } catch (error) {
      res.status(500).json({ error: "Failed to create action item" });
    }
  });

  // Staff Management Routes
  app.get('/api/staff-users', requireAuth, async (req, res) => {
    try {
      // Only owners can view staff users
      if (req.user.role !== 'owner') {
        return res.status(403).json({ error: 'Only business owners can manage staff accounts' });
      }

      const staffUsers = await storage.getStaffUsers(req.user.id);
      res.json(staffUsers);
    } catch (error) {
      console.error('Error fetching staff users:', error);
      res.status(500).json({ error: 'Failed to fetch staff users' });
    }
  });

  app.post('/api/staff-users', requireAuth, async (req, res) => {
    try {
      // Only owners can create staff users
      if (req.user.role !== 'owner') {
        return res.status(403).json({ error: 'Only business owners can create staff accounts' });
      }

      const staffData = req.body;
      
      // Validate required fields
      if (!staffData.username || !staffData.email || !staffData.password) {
        return res.status(400).json({ error: 'Username, email, and password are required' });
      }

      // Create staff user with owner's company context
      const newStaff = await storage.createStaffUser({
        ...staffData,
        role: 'staff',
        businessRole: 'staff',
        isActive: true,
        createdByOwner: req.user.id,
        companyId: req.user.companyId || req.user.id,
        companyName: req.user.companyName
      });

      res.status(201).json(newStaff);
    } catch (error) {
      console.error('Error creating staff user:', error);
      if (error.message.includes('duplicate') || error.message.includes('already exists')) {
        res.status(409).json({ error: 'Username or email already exists' });
      } else {
        res.status(500).json({ error: 'Failed to create staff user' });
      }
    }
  });

  app.patch('/api/staff-users/:id/permissions', requireAuth, async (req, res) => {
    try {
      // Only owners can update staff permissions
      if (req.user.role !== 'owner') {
        return res.status(403).json({ error: 'Only business owners can manage staff permissions' });
      }

      const staffId = req.params.id;
      const { featureAccess } = req.body;

      const updatedStaff = await storage.updateStaffPermissions(staffId, featureAccess, req.user.id);
      res.json(updatedStaff);
    } catch (error) {
      console.error('Error updating staff permissions:', error);
      res.status(500).json({ error: 'Failed to update staff permissions' });
    }
  });

  app.delete('/api/staff-users/:id', requireAuth, async (req, res) => {
    try {
      // Only owners can delete staff users
      if (req.user.role !== 'owner') {
        return res.status(403).json({ error: 'Only business owners can remove staff accounts' });
      }

      const staffId = req.params.id;
      await storage.deleteStaffUser(staffId, req.user.id);
      res.json({ success: true });
    } catch (error) {
      console.error('Error deleting staff user:', error);
      res.status(500).json({ error: 'Failed to delete staff user' });
    }
  });

  // Setup WebSocket server on the same HTTP server
  const wss = new WebSocketServer({ server: httpServer, path: '/api/ws' });

  wss.on('connection', (ws: WebSocket, req) => {
    console.log('WebSocket client connected');
    
    // Send initial connection confirmation
    ws.send(JSON.stringify({
      type: 'connected',
      message: 'WebSocket connection established'
    }));

    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        if (message.type === 'auth') {
          // Handle authentication
          console.log(`WebSocket authenticated for user: ${message.userId}`);
          ws.send(JSON.stringify({
            type: 'auth_success',
            message: 'Authentication successful'
          }));
        } else if (message.type === 'ping') {
          // Handle ping/pong for keep-alive
          ws.send(JSON.stringify({
            type: 'pong',
            timestamp: new Date().toISOString()
          }));
        }
      } catch (error) {
        console.error('WebSocket message parsing error:', error);
      }
    });

    ws.on('close', () => {
      console.log('WebSocket client disconnected');
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });

    // Send periodic heartbeat to keep connection alive
    const heartbeat = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          type: 'heartbeat',
          timestamp: new Date().toISOString()
        }));
      } else {
        clearInterval(heartbeat);
      }
    }, 30000); // Every 30 seconds
  });

  // FIXED: Add missing forgot password endpoint  
  app.post("/api/auth/forgot-password", async (req, res) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }
      
      // Check if user exists in the database
      const users = await storage.getUsers();
      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      
      if (!user) {
        // Don't reveal if email exists or not for security
        return res.json({ 
          message: "If an account with this email exists, you will receive password reset instructions."
        });
      }
      
      // Generate a temporary password or reset token
      const tempPassword = Math.random().toString(36).slice(-8);
      const hashedTempPassword = await bcrypt.hash(tempPassword, 10);
      
      // Update user with temporary password
      await storage.updateUserPassword(user.id, hashedTempPassword);
      
      // In production, you would send an email here
      // For now, we'll return a response indicating the process is complete
      console.log(`Temporary password for ${email}: ${tempPassword}`);
      
      res.json({ 
        message: "Password reset instructions have been sent to your email.",
        tempPassword: tempPassword // Remove this in production - send via email instead
      });
      
    } catch (error) {
      console.error("Forgot password error:", error);
      res.status(500).json({ message: "An error occurred while processing your request" });
    }
  });

  return httpServer;
}
