import os
import chromadb
from typing import List, Dict, Any
from .config import CHROMA_DB_PATH

class RAGService:
    def __init__(self):
        # Create storage folder if it does not exist
        os.makedirs(CHROMA_DB_PATH, exist_ok=True)
        self.client = chromadb.PersistentClient(path=CHROMA_DB_PATH)

    def _get_collection_name(self, provider_name: str) -> str:
        # Separate collections by provider due to embedding dimension differences
        # (e.g. OpenAI = 1536, Ollama nomic-embed-text = 768)
        return f"lenny_transcripts_{provider_name.lower()}"

    def get_collection(self, provider_name: str):
        collection_name = self._get_collection_name(provider_name)
        return self.client.get_or_create_collection(name=collection_name)

    def count_documents(self, provider_name: str) -> int:
        collection = self.get_collection(provider_name)
        return collection.count()

    def add_chunks(self, provider_name: str, chunks: List[Dict[str, Any]], embeddings: List[List[float]]):
        """
        chunks is a list of dicts:
        [
            {
                "id": "doc1_chunk0",
                "text": "content...",
                "metadata": {"source": "doc1.txt", "chunk_index": 0}
            }
        ]
        """
        if not chunks:
            return
            
        collection = self.get_collection(provider_name)
        
        ids = [c["id"] for c in chunks]
        documents = [c["text"] for c in chunks]
        metadatas = [c["metadata"] for c in chunks]

        collection.add(
            ids=ids,
            embeddings=embeddings,
            documents=documents,
            metadatas=metadatas
        )

    def query_similar(self, provider_name: str, query_embedding: List[float], top_k: int = 4) -> List[Dict[str, Any]]:
        collection = self.get_collection(provider_name)
        
        if collection.count() == 0:
            return []

        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=top_k
        )

        retrieved = []
        if results and "documents" in results and results["documents"]:
            docs = results["documents"][0]
            metas = results["metadatas"][0] if "metadatas" in results else [{}] * len(docs)
            ids = results["ids"][0]
            distances = results["distances"][0] if "distances" in results else [0.0] * len(docs)

            for i in range(len(docs)):
                retrieved.append({
                    "id": ids[i],
                    "text": docs[i],
                    "metadata": metas[i],
                    "distance": distances[i]
                })

        return retrieved

def chunk_text(text: str, filename: str, chunk_size: int = 800, overlap: int = 150) -> List[Dict[str, Any]]:
    """Chunks text into segments of length `chunk_size` characters with `overlap` character overlap."""
    chunks = []
    
    # Standardize whitespace
    text = " ".join(text.split())
    
    if len(text) <= chunk_size:
        return [{
            "id": f"{filename}_0",
            "text": text,
            "metadata": {"source": filename, "chunk_index": 0}
        }]

    start = 0
    chunk_index = 0
    
    while start < len(text):
        end = start + chunk_size
        
        # Adjust end to land on a space boundary if possible
        if end < len(text):
            # Look backwards up to 50 characters to find a space
            space_index = text.rfind(" ", end - 50, end)
            if space_index != -1:
                end = space_index

        chunk_content = text[start:end].strip()
        
        if chunk_content:
            chunks.append({
                "id": f"{filename}_{chunk_index}",
                "text": chunk_content,
                "metadata": {"source": filename, "chunk_index": chunk_index}
            })
            chunk_index += 1
            
        start = end - overlap
        # Prevent infinite loops if end is smaller than start
        if start >= len(text) or (end - start) <= 0:
            break

    return chunks
