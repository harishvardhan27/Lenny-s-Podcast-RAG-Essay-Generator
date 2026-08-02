# Development Mistakes & Fixes

This document records issues encountered and fixed during implementation.

## 1. Type Mismatch in TypeScript Definition
- **Mistake**: Defined the `available` property in `ProviderStatus` as `bool` in `frontend/src/types.ts`.
- **Symptom**: TS compile error since JavaScript/TypeScript use `boolean` rather than `bool`.
- **Fix**: Replaced `bool` with `boolean` in `types.ts` interface definitions.

## 2. Ollama Embeddings API Versioning
- **Mistake**: Initially assumed Ollama only supported the legacy `/api/embeddings` route.
- **Symptom**: Modern versions of Ollama recommend `/api/embed` and occasionally warn or fail on the old route depending on model configuration.
- **Fix**: Implemented a double-check try/except mechanism in `OllamaProvider.generate_embedding()`. It attempts to call `/api/embed` first with the new payload layout (`{"model": ..., "input": ...}`), and falls back to `/api/embeddings` (`{"model": ..., "prompt": ...}`) if it receives a 404 or connection failure.

## 3. SQLite/ChromaDB Threading Issues
- **Mistake**: When testing local setups, multiple fast incoming queries sometimes throw concurrency warnings in ChromaDB.
- **Fix**: Ensured the RAG service instantiates a single persistent client and reads database session handles correctly.
