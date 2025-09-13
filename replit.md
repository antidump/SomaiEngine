# Somai - Somnia AI Assistant

## Overview

Somai is a comprehensive AI-powered assistant system designed specifically for the Somnia blockchain ecosystem. The project serves as a multi-platform solution that provides intelligent support for Somnia blockchain development, smart contracts, network information, and documentation through Discord bot integration, web interface, and REST API access.

The system implements a sophisticated RAG (Retrieval-Augmented Generation) pipeline that crawls Somnia documentation to provide accurate, contextual responses. It features multi-LLM routing capabilities through OpenRouter and Zhipu APIs, enabling optimized responses based on query type and complexity.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Monorepo Structure
The project follows a monorepo architecture with separate applications for different concerns:
- **API Service** (`apps/api`): Fastify-based REST API handling chat requests, RPC queries, and health checks
- **RAG Service** (`apps/rag`): Document ingestion, embedding generation, and vector search using Qdrant
- **Discord Bot** (`apps/bot`): Discord.js v14 integration with automatic thread creation
- **Studio Web App** (`apps/studio`): React-based web playground (shares components with main client)
- **Main Client** (`client`): React + Vite web interface with shadcn/ui components

### Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for fast development
- **UI System**: shadcn/ui components built on Radix UI primitives with Tailwind CSS
- **State Management**: TanStack Query for server state and React Context for local state
- **Routing**: Wouter for lightweight client-side routing
- **Styling**: Tailwind CSS with CSS variables for theming (light/dark mode support)

### Backend Architecture
- **API Layer**: Fastify framework chosen for performance and TypeScript support
- **Multi-LLM Routing**: Intelligent model selection based on query mode:
  - DeepSeek Chat v3.1 for reasoning/concepts
  - Qwen 2.5-72B for code/documentation
  - Meta Llama 3.1-405B for premium queries
  - GLM-4.5-Air for multilingual fallback
  - Mistral 7B for casual/fast responses
- **RAG Pipeline**: Custom implementation with Cheerio for web scraping, text chunking, and Qdrant vector storage
- **RPC Integration**: Direct Somnia testnet RPC calls for blockchain queries

### Data Storage Solutions
- **Vector Database**: Qdrant for storing document embeddings and similarity search
- **Schema Management**: Drizzle ORM with PostgreSQL for structured data (users, messages, documents)
- **Memory Storage**: In-memory storage implementation for development with interface for easy database swapping
- **Session Management**: UUID-based session tracking for conversation continuity

### Authentication and Authorization
- Basic session-based approach with UUID session IDs
- No complex authentication implemented - focuses on functionality over security
- Environment variable-based API key management for external services

### Chat Interface Design
- **Mode-based Conversations**: Auto, concept, code, casual, and premium modes
- **Thread-like Interface**: Message history with role-based styling
- **Real-time Features**: Auto-scrolling, typing indicators, and responsive design
- **Quick Actions**: Predefined prompts for common Somnia blockchain queries

### Error Handling and Resilience
- Graceful degradation when RAG service is unavailable
- Fallback mechanisms for LLM routing
- Comprehensive error logging and user-friendly error messages
- Health check endpoints for service monitoring