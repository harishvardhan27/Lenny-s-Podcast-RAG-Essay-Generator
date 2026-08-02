import os
import argparse
from typing import List
from .config import CHROMA_DB_PATH
from .llm import get_llm_provider, LLMProviderError
from .rag import RAGService, chunk_text

TRANSCRIPTS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "transcripts")

def seed_knowledge_base(provider_name: str) -> int:
    """
    Reads transcript files, chunks them, generates embeddings for the specified
    provider, and stores them in ChromaDB.
    Returns the total number of chunks successfully seeded.
    """
    provider_name = provider_name.lower()
    if provider_name not in ["openai", "groq"]:
        raise ValueError(f"Invalid provider: {provider_name}. Choose 'openai' or 'groq'.")

    print(f"Starting seed process for provider: {provider_name}...")
    
    # Initialize services
    provider = get_llm_provider(provider_name)
    rag_service = RAGService()
    
    # Check provider availability
    if not provider.is_available():
        raise LLMProviderError(f"Provider '{provider_name}' is not currently available/running. Please check your environment variables or local service.")

    # Read transcript files
    if not os.path.exists(TRANSCRIPTS_DIR):
        print(f"Transcripts directory not found: {TRANSCRIPTS_DIR}. Creating empty directory.")
        os.makedirs(TRANSCRIPTS_DIR, exist_ok=True)
        return 0

    all_chunks = []
    for file_name in os.listdir(TRANSCRIPTS_DIR):
        if file_name.endswith(".txt"):
            file_path = os.path.join(TRANSCRIPTS_DIR, file_name)
            print(f"Reading file: {file_name}")
            with open(file_path, "r", encoding="utf-8") as f:
                content = f.read()
            
            # Chunk the transcript text
            chunks = chunk_text(content, file_name)
            all_chunks.extend(chunks)
            print(f"Generated {len(chunks)} chunks for {file_name}")

    if not all_chunks:
        print("No transcripts found to seed.")
        return 0

    # Generate embeddings and add to collection
    print(f"Generating embeddings for {len(all_chunks)} chunks using {provider_name}...")
    embeddings = []
    successful_chunks = []
    
    for i, chunk in enumerate(all_chunks):
        try:
            print(f"Embedding chunk {i+1}/{len(all_chunks)}...")
            emb = provider.generate_embedding(chunk["text"])
            embeddings.append(emb)
            successful_chunks.append(chunk)
        except Exception as e:
            print(f"Failed to generate embedding for chunk {chunk['id']}: {e}")
            continue

    if successful_chunks:
        # Clear existing entries in the collection to prevent duplicate accumulation
        collection = rag_service.get_collection(provider_name)
        # ChromaDB delete using ids or a where clause
        # A simple delete of all items can be done by fetching existing ids and deleting them
        existing = collection.get()
        if existing and "ids" in existing and existing["ids"]:
            print(f"Clearing {len(existing['ids'])} existing chunks from collection '{collection.name}'...")
            collection.delete(ids=existing["ids"])
            
        print(f"Adding {len(successful_chunks)} chunks to ChromaDB...")
        rag_service.add_chunks(provider_name, successful_chunks, embeddings)
        print(f"Seeding completed successfully for {provider_name}!")
        return len(successful_chunks)
    else:
        print("No chunks were successfully embedded.")
        return 0

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Seed Lenny podcast transcripts in ChromaDB.")
    parser.add_argument("--provider", type=str, required=True, choices=["openai", "groq"], help="LLM Provider for embeddings (openai or groq)")
    args = parser.parse_args()
    
    try:
        count = seed_knowledge_base(args.provider)
        print(f"Seeded {count} chunks.")
    except Exception as e:
        print(f"Error seeding database: {e}")
