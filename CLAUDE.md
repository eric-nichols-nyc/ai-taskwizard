# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository Overview

This is AI Taskmaster, a Turborepo monorepo containing multiple micro-frontend applications for productivity and task management. The project uses a modern architecture with Module Federation, Supabase for data, and comprehensive Taskmaster workflow management.

## Architecture

### Monorepo Structure
- **apps/**: Individual applications with Module Federation setup
  - **host/**: Main shell application that hosts other micro-frontends
  - **kanban/**: Kanban board application with drag-and-drop functionality
  - **dashboard/**: Main dashboard with tasks, weather, and calendar widgets
  - **calendar/**: Calendar application for task scheduling
  - **routines/**: Pomodoro timer and routine management
  - **focus/**: Focus mode application
  - **notes/**: Note-taking application
  - **settings/**: Settings management
  - **api/**: Express API server with authentication middleware
  - **studio/**: Development studio tools

- **packages/**: Shared packages
  - **design-system/**: Core design tokens and components
  - **ui/**: Shared React components
  - **utils/**: Utilities including Supabase client and API helpers
  - **auth/**: Authentication utilities
  - **database/**: Database schema and migrations
  - **supabase/**: Supabase configuration and types

### Technology Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS
- **Backend**: Node.js, Express, Supabase
- **Build System**: Turborepo with pnpm workspaces
- **Module Federation**: Vite federation for micro-frontends
- **Testing**: Vitest, React Testing Library
- **Deployment**: Vercel

## Development Commands

### Primary Commands
```bash
# Development (all apps)
pnpm dev

# Build all apps
pnpm build

# Lint all packages
pnpm lint

# Format code
pnpm format

# Type checking
pnpm check-types

# Clean dependencies
pnpm clean
```

### Individual App Commands
```bash
# Specific app development
pnpm dev:kanban
pnpm build:kanban
pnpm build:dashboard
pnpm build:host
pnpm build:calendar
pnpm build:notes
pnpm build:focus
pnpm build:settings

# Preview builds
pnpm preview:apps
```

### Testing
```bash
# Run tests (individual apps with vitest.config.ts)
cd apps/kanban && pnpm test
cd apps/dashboard && pnpm test
cd apps/routines && pnpm test
```

## Module Federation & Remote Entries

This project uses Module Federation for micro-frontend architecture. Each remote app must expose a `remoteEntry.js` file:

- **Host app**: Consumes all remote applications
- **Remote apps**: Expose specific components/pages
- **Environment variables**: Control remote URLs for different environments

### Remote Entry Validation
```bash
# Check if remote entries are accessible
pnpm check:remotes
```

## Taskmaster Integration

The project integrates with Taskmaster for workflow management. Key patterns:

### Taskmaster Workflow
1. Use MCP tools when available (preferred in development environments)
2. Fall back to CLI commands for direct terminal interaction
3. Follow tagged task lists for multi-context development
4. Use research tool frequently for fresh information

### Key Taskmaster Commands
- `task-master init`: Initialize project with tasks
- `task-master parse-prd`: Generate tasks from PRD
- `task-master list`: View current tasks
- `task-master next`: Get next available task
- `task-master expand --id=<id>`: Break down complex tasks

## Code Conventions

### Component Structure
- Use TypeScript interfaces for all props
- Follow the design system patterns from `packages/design-system/`
- Implement proper error boundaries
- Use consistent Tailwind CSS classes

### Kanban Implementation
The kanban app follows a modular architecture:
- **KanbanBoard**: Main orchestrator component
- **Board**: Drag & drop container
- **Column**: Individual column component  
- **TaskCard**: Individual task component
- **KanbanDataTransformer**: Optimized data processing

### State Management
- Use React hooks for local state
- Supabase for persistent data
- Context providers for shared state
- Avoid prop drilling with proper component composition

### API Integration
- All API calls go through utilities in `packages/utils/src/api/`
- Use Supabase client from `packages/utils/src/supabase/`
- Implement proper error handling and loading states

## Development Workflow

1. **Feature Development**: Create feature branches matching task contexts
2. **Module Federation**: Ensure remote entry URLs are updated for new deployments
3. **Testing**: Run tests for affected apps before commits
4. **Dependencies**: Build shared packages before dependent apps
5. **Deployment**: Each app deploys independently to Vercel

## Package Dependencies

### Build Order Requirements
1. Build `@turbo-with-tailwind-v4/utils` first
2. Build `@turbo-with-tailwind-v4/design-system` (depends on utils)
3. Build individual apps (depend on design-system CSS)

### Package Management
- Use pnpm for all package operations
- Node.js 20.x required
- pnpm 9.4.0 required

## Supabase Integration

- Database operations through `packages/supabase/`
- Authentication via `packages/auth/`
- Generated types in `packages/supabase/src/generated/`
- RLS policies defined in project root SQL files

## Environment Configuration

- Each app has its own `.env` configuration
- Remote federation URLs configured via environment variables
- Supabase configuration in shared packages
- API keys managed through environment variables

## Troubleshooting

### Common Issues
1. **Module Federation**: Verify remote entry URLs return JavaScript, not HTML
2. **Build Dependencies**: Ensure shared packages are built before apps
3. **Supabase Connection**: Check environment variables and client configuration
4. **TypeScript Errors**: Run `pnpm check-types` to identify issues

### Remote Entry Debugging
- Visit remote URLs directly to verify accessibility
- Check Vercel deployment output directory is set to `dist`
- Avoid rewrites that redirect JS files to index.html