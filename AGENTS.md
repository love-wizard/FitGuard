# AGENTS.md - Development Guidelines

## Build & Test Commands
- Build: `npm run build` (when package.json exists)
- Test: `npm test` or `npm run test`
- Single test: `npm test -- --testNamePattern="test_name"`
- Lint: `npm run lint` or `eslint .`
- Typecheck: `npm run typecheck` or `tsc --noEmit`

## Code Style Guidelines
- **Imports**: Group by external libs, internal modules, relative imports
- **Formatting**: Use Prettier with 2-space indentation
- **Types**: Use TypeScript strict mode, explicit return types for functions
- **Naming**: camelCase for variables/functions, PascalCase for classes/components
- **Error handling**: Use try/catch with proper error types, avoid generic Error
- **File naming**: kebab-case for files, PascalCase for React components

## Project Structure
- Source code in `src/` directory
- Tests in `__tests__/` or `test/` directories
- Configuration files at root level

## Development Workflow
1. Run linting before committing
2. Ensure all tests pass
3. Use descriptive commit messages
4. Follow existing patterns in codebase
