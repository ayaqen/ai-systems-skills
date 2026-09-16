---
name: rag-systems
description: "Use when building, auditing, or debugging retrieval-augmented generation systems, vector search, chunking, reranking, citations, grounding, or knowledge-base QA. For grading answers, use llm-evaluation."
metadata:
  version: 0.1.0
---

# RAG Systems

Treat retrieval as a measurable system, not a vector database checkbox.

## Workflow

1. Read `.agents/system-context.md` if available; mark source authority, privacy, and freshness assumptions.
2. Define the answerable question set and source authority.
3. Choose ingestion rules: document types, metadata, freshness, permissions, and deletion.
4. Design chunking by semantic unit, not arbitrary token size alone.
5. Add hybrid retrieval when exact terms matter.
6. Add reranking when top-k retrieval is noisy.
7. Require grounded answers with citations or source references.
8. Evaluate retrieval separately from generation.

## Output

- source inventory
- chunking plan
- metadata schema
- retrieval eval set
- grounding rules
- freshness and deletion policy

## Failure Modes

- chunking destroys context
- retrieval ignores permissions
- generation invents unsupported claims
- stale documents outrank authoritative updates

## Related Skills

- `system-context`
- `data-pipelines`
- `llm-evaluation`
- `ai-observability`
