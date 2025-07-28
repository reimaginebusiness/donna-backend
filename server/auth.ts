import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Express } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import bcrypt from "bcrypt";
import { storage } from "./mongodb-adapter";
import { User as SelectUser, insertUserSchema } from "@shared/schema";

declare global {
  namespace Express {
    interface User extends SelectUser {}
  }
}

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
  try {
    // Check if password is bcrypt hashed (starts with $2b$)
    if (stored.startsWith('$2b$')) {
      return await bcrypt.compare(supplied, stored);
    }
    
    // Otherwise use scrypt comparison
    const [hashed, salt] = stored.split(".");
    if (!hashed || !salt) {
      console.log('Invalid scrypt password format');
      return false;
    }
    
    const hashedBuf = Buffer.from(hashed, "hex");
    const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
    return timingSafeEqual(hashedBuf, suppliedBuf);
  } catch (error) {
    console.error('Password comparison error:', error);
    return false;
  }
}

export function setupAuth(app: Express) {
  const sessionSettings: session.SessionOptions = {
    secret: process.env.SESSION_SECRET || "default-secret-change-in-production",
    resave: false,
    saveUninitialized: false,
    store: storage.sessionStore,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 8 * 60 * 60 * 1000, // 8 hours (auto-logout for inactive users)
      sameSite: 'strict',
    },
  };

  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  // Google OAuth Strategy (only if credentials are provided)
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    passport.use(
      new GoogleStrategy(
        {
          clientID: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          callbackURL: "/api/auth/google/callback"
        },
        async (accessToken, refreshToken, profile, done) => {
          try {
            // Check if user exists by email
            let user = await storage.getUserByEmail(profile.emails?.[0]?.value || '');
            
            if (!user) {
              // Create new user from Google profile
              const newUser = await storage.createUser({
                username: profile.displayName || profile.emails?.[0]?.value || '',
                email: profile.emails?.[0]?.value || '',
                password: '', // OAuth users don't need password
                role: 'business_user',
                emailVerified: true,
                isActive: true,
                authProvider: 'google',
                googleId: profile.id
              });
              return done(null, newUser);
            }
            
            return done(null, user);
          } catch (error) {
            console.error('Google OAuth error:', error);
            return done(error, null);
          }
        }
      )
    );
  }

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        console.log('Login attempt:', { username, passwordLength: password.length });
        
        // Use storage layer methods that include password field for authentication
        let user = await storage.getUserByUsernameWithPassword(username);
        console.log('User found by username:', user ? 'Yes' : 'No');
        
        // If not found by username, try by email (for admin login)
        if (!user) {
          // For email login, we need to create a method that includes password
          user = await storage.getUserByEmailWithPassword(username);
          console.log('User found by email:', user ? 'Yes' : 'No');
        }
        
        if (!user) {
          console.log('No user found for:', username);
          return done(null, false);
        }

        console.log('User details:', {
          username: user.username,
          email: user.email,
          role: user.role,
          passwordFormat: user.password?.substring(0, 10) + '...'
        });

        const isValid = await comparePasswords(password, user.password);
        console.log('Password validation result:', isValid);
        
        // Extra debug for bcrypt
        if (user.password.startsWith('$2b$')) {
          console.log('Testing bcrypt directly...');
          const directBcrypt = await bcrypt.compare(password, user.password);
          console.log('Direct bcrypt result:', directBcrypt);
        }
        
        if (!isValid) {
          return done(null, false);
        } else {
          // Update last login without breaking session
          try {
            await storage.updateUserLastLogin(user.id);
          } catch (error) {
            console.log('Non-critical: Failed to update last login');
          }
          return done(null, user);
        }
      } catch (error) {
        console.error('Authentication error:', error);
        return done(error);
      }
    }),
  );

  passport.serializeUser((user, done) => {
    done(null, user.id);
  });
  passport.deserializeUser(async (id: string | number, done) => {
    try {
      const user = await storage.getUser(id);
      if (user) {
        done(null, user);
      } else {
        done(null, false);
      }
    } catch (error) {
      console.error('Error deserializing user:', error);
      done(null, false);
    }
  });

  // Check if email is eligible for registration (converted client)
  app.post("/api/check-registration-eligibility", async (req, res) => {
    try {
      const { email } = req.body;
      
      // Check if this email belongs to a converted client
      console.log('Checking registration eligibility for:', email);
      const clients = await storage.getClients();
      console.log('Total clients found:', clients.length);
      console.log('Available clients:', clients.map(c => ({ 
        businessName: c.businessName, 
        primaryContactEmail: c.primaryContactEmail 
      })));
      
      const eligibleClient = clients.find(client => 
        client.primaryContactEmail === email
      );
      
      if (eligibleClient) {
        // Check if user already exists for this email
        const existingUser = await storage.getUserByEmail(email);
        if (existingUser) {
          return res.json({ 
            eligible: false, 
            message: "Account already exists for this email. Please login instead." 
          });
        }
        
        return res.json({ 
          eligible: true, 
          clientName: eligibleClient.businessName,
          message: "Email is eligible for registration" 
        });
      } else {
        return res.json({ 
          eligible: false, 
          message: "This email is not authorized for registration. Please contact your administrator." 
        });
      }
    } catch (error) {
      console.error('Registration eligibility check error:', error);
      res.status(500).json({ message: "Failed to check registration eligibility" });
    }
  });

  // Registration endpoint for converted clients
  app.post("/api/register", async (req, res, next) => {
    try {
      const { email, username, password } = req.body;
      
      // Basic validation
      if (!email || !username || !password) {
        return res.status(400).json({ message: "Email, username, and password are required" });
      }
      
      // Check if email is eligible (converted client)
      const clients = await storage.getClients();
      const eligibleClient = clients.find(client => 
        client.primaryContactEmail === email
      );
      
      if (!eligibleClient) {
        return res.status(400).json({ 
          message: "This email is not authorized for registration. Please contact your administrator." 
        });
      }
      
      const existingUser = await storage.getUserByUsername(username);
      if (existingUser) {
        return res.status(400).json({ message: "Username already exists" });
      }

      const existingEmail = await storage.getUserByEmail(email);
      if (existingEmail) {
        return res.status(400).json({ message: "Email already registered. Please login instead." });
      }

      // Get features assigned to this client during conversion
      const clientFeatures = eligibleClient.features || [];
      console.log('Client features during registration:', clientFeatures);
      
      // Create user account for the converted client with assigned features
      const user = await storage.createUser({
        email,
        username,
        password: password, // Let createUser handle the hashing
        role: 'owner',
        companyName: eligibleClient.businessName,
        featureAccess: clientFeatures
      });

      req.login(user, (err) => {
        if (err) return next(err);
        res.status(201).json({ ...user, password: undefined });
      });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(400).json({ message: "Registration failed. Please try again." });
    }
  });

  // Login endpoint
  app.post("/api/login", passport.authenticate("local"), async (req, res) => {
    // Update last login time
    await storage.updateUserLastLogin(req.user!.id);
    res.status(200).json({ ...req.user, password: undefined });
  });

  // Logout endpoint
  app.post("/api/logout", (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });

  // Get current user
  app.get("/api/user", (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    res.json({ ...req.user, password: undefined });
  });

  // Admin routes for user management
  app.get("/api/admin/users", requireAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users.map(user => ({ ...user, password: undefined })));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.put("/api/admin/users/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const userData = req.body;
      
      // Don't allow password updates through this endpoint
      if (userData.password) {
        delete userData.password;
      }
      
      const updatedUser = await storage.updateUser(id, userData);
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json({ ...updatedUser, password: undefined });
    } catch (error) {
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  app.delete("/api/admin/users/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      // Don't allow admin to delete themselves
      if (id === req.user!.id) {
        return res.status(400).json({ message: "Cannot delete your own account" });
      }
      
      const success = await storage.deleteUser(id);
      if (!success) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.sendStatus(204);
    } catch (error) {
      res.status(500).json({ message: "Failed to delete user" });
    }
  });
}

// Middleware to require authentication
export function requireAuth(req: any, res: any, next: any) {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Authentication required" });
  }
  next();
}

// Middleware to require admin role
export function requireAdmin(req: any, res: any, next: any) {
  if (!req.isAuthenticated() || req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
}

// Middleware to require business user or admin role
export function requireBusinessUser(req: any, res: any, next: any) {
  if (!req.isAuthenticated() || !["admin", "business_user"].includes(req.user.role)) {
    return res.status(403).json({ message: "Business user access required" });
  }
  next();
}