import requests
from openai import OpenAI
from typing import List, Dict, Any, Tuple
from .config import (
    OPENAI_API_KEY,
    GROQ_API_KEY,
    GROQ_CHAT_MODEL
)

class LLMProviderError(Exception):
    """Custom exception raised when an LLM provider is unavailable or fails."""
    pass

class OpenAIProvider:
    def __init__(self):
        if not OPENAI_API_KEY:
            self.client = None
        else:
            self.client = OpenAI(api_key=OPENAI_API_KEY)

    def is_available(self) -> bool:
        if not self.client:
            return False
        try:
            # Quick check by listing models
            self.client.models.list()
            return True
        except Exception:
            return False

    def generate_chat(self, messages: List[Dict[str, str]], system_prompt: str = None) -> str:
        if not self.client:
            raise LLMProviderError("OpenAI API key is missing. Please set OPENAI_API_KEY in your environment.")
        
        formatted_messages = []
        if system_prompt:
            formatted_messages.append({"role": "system", "content": system_prompt})
        formatted_messages.extend(messages)

        try:
            response = self.client.chat.completions.create(
                model="gpt-4o-mini",
                messages=formatted_messages,
                temperature=0.7,
                max_tokens=2500 # Support long outputs like essays
            )
            return response.choices[0].message.content or ""
        except Exception as e:
            raise LLMProviderError(f"OpenAI Generation Error: {str(e)}")

    def generate_embedding(self, text: str) -> List[float]:
        if not self.client:
            raise LLMProviderError("OpenAI API key is missing. Please set OPENAI_API_KEY in your environment.")
        try:
            response = self.client.embeddings.create(
                model="text-embedding-3-small",
                input=[text]
            )
            return response.data[0].embedding
        except Exception as e:
            raise LLMProviderError(f"OpenAI Embedding Error: {str(e)}")


class GroqProvider:
    def __init__(self):
        if not GROQ_API_KEY:
            self.client = None
        else:
            self.client = OpenAI(
                api_key=GROQ_API_KEY,
                base_url="https://api.groq.com/openai/v1"
            )

    def is_available(self) -> bool:
        if not self.client:
            return False
        try:
            self.client.models.list()
            return True
        except Exception:
            return False

    def generate_chat(self, messages: List[Dict[str, str]], system_prompt: str = None) -> str:
        if not self.client:
            raise LLMProviderError("Groq API key is missing. Please set GROQ_API_KEY in your environment.")
        
        formatted_messages = []
        if system_prompt:
            formatted_messages.append({"role": "system", "content": system_prompt})
        formatted_messages.extend(messages)

        try:
            response = self.client.chat.completions.create(
                model=GROQ_CHAT_MODEL,
                messages=formatted_messages,
                temperature=0.7,
                max_tokens=2500 # Support long outputs like essays
            )
            return response.choices[0].message.content or ""
        except Exception as e:
            raise LLMProviderError(f"Groq Generation Error: {str(e)}")

    def generate_embedding(self, text: str) -> List[float]:
        try:
            from sentence_transformers import SentenceTransformer
            if not hasattr(self, '_embed_model'):
                self._embed_model = SentenceTransformer('all-MiniLM-L6-v2')
            embedding = self._embed_model.encode(text).tolist()
            return embedding
        except Exception as e:
            raise LLMProviderError(f"Groq Local Embedding Error: {str(e)}")


def get_llm_provider(provider_name: str):
    if provider_name.lower() == "openai":
        return OpenAIProvider()
    elif provider_name.lower() == "groq":
        return GroqProvider()
    else:
        raise ValueError(f"Unknown LLM provider: {provider_name}")
