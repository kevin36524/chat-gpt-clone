# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

- `pnpm dev` - Start development server with Turbopack for fast builds
- `pnpm build` - Build for production
- `pnpm start` - Start production server
- `pnpm lint` - Run ESLint with Next.js TypeScript configuration

## Project Architecture

This is a Next.js 15 application using the App Router with TypeScript and Tailwind CSS v4. The project is set up with shadcn/ui components (New York style) and includes:

### Tech Stack
- **Framework**: Next.js 15.4.6 with App Router
- **UI**: shadcn/ui components with Tailwind CSS v4 and lucide-react icons
- **Styling**: class-variance-authority, clsx, and tailwind-merge for component variants
- **TypeScript**: Strict mode enabled with path aliases (`@/*` maps to root)
- **Package Manager**: pnpm (evidenced by pnpm-lock.yaml)

### Directory Structure
- `app/` - Next.js App Router pages and layouts
- `lib/` - Utility functions (currently contains `cn()` for class merging)
- `components/` - Planned location for reusable components (shadcn/ui configured)
- `public/` - Static assets

### Key Configuration
- **shadcn/ui**: Configured for New York style with CSS variables, RSC support
- **Aliases**: Components at `@/components`, utils at `@/lib/utils`, UI components at `@/components/ui`
- **Fonts**: Uses Geist Sans and Geist Mono fonts from Google Fonts
- **ESLint**: Next.js core-web-vitals and TypeScript rules

### Component Development
When adding components, use the existing shadcn/ui configuration. The `cn()` utility in `lib/utils.ts` should be used for conditional class merging. Follow the established patterns in `app/page.tsx` for consistent styling with Tailwind CSS.