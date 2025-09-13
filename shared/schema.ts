import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

// Chat messages table
export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  content: text("content").notNull(),
  role: text("role").notNull(), // 'user' | 'assistant'
  timestamp: timestamp("timestamp").defaultNow(),
  sessionId: text("session_id"),
  metadata: jsonb("metadata"), // For storing model info, sources, etc.
});

// RAG documents table
export const documents = pgTable("documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  url: text("url").notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  chunks: jsonb("chunks"), // Array of text chunks
  embedding: text("embedding"), // Serialized embedding vector
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Chat types
export const ChatMode = z.enum(['auto', 'concept', 'code', 'casual', 'premium']);

export const ChatMessage = z.object({
  id: z.string(),
  content: z.string(),
  role: z.enum(['user', 'assistant']),
  timestamp: z.date(),
  sessionId: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

export const ChatRequest = z.object({
  message: z.string().min(1).max(4000),
  mode: ChatMode.default('auto'),
  sessionId: z.string().optional(),
});

export const ChatResponse = z.object({
  id: z.string(),
  content: z.string(),
  role: z.literal('assistant'),
  timestamp: z.date(),
  sessionId: z.string(),
  metadata: z.object({
    model: z.string(),
    sources: z.array(z.object({
      title: z.string(),
      url: z.string(),
      snippet: z.string(),
    })).optional(),
  }),
});

// RAG types
export const RAGDocument = z.object({
  id: z.string(),
  url: z.string(),
  title: z.string(),
  content: z.string(),
  chunks: z.array(z.string()),
  embedding: z.string().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const SearchResult = z.object({
  id: z.string(),
  title: z.string(),
  url: z.string(),
  snippet: z.string(),
  score: z.number(),
});

// Schema exports
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertMessageSchema = createInsertSchema(messages).pick({
  content: true,
  role: true,
  sessionId: true,
  metadata: true,
});

export const insertDocumentSchema = createInsertSchema(documents).pick({
  url: true,
  title: true,
  content: true,
  chunks: true,
  embedding: true,
});

// Type exports
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Document = typeof documents.$inferSelect;

export type ChatModeType = z.infer<typeof ChatMode>;
export type ChatMessageType = z.infer<typeof ChatMessage>;
export type ChatRequestType = z.infer<typeof ChatRequest>;
export type ChatResponseType = z.infer<typeof ChatResponse>;
export type RAGDocumentType = z.infer<typeof RAGDocument>;
export type SearchResultType = z.infer<typeof SearchResult>;
