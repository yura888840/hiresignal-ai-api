export class GeminiEmbeddingPart {
    text: string;
}

export class GeminiEmbeddingContent {
    parts: GeminiEmbeddingPart[] = [];
}

export class GeminiEmbeddingRequest {
    model: string = 'models/gemini-embedding-001';
    content: GeminiEmbeddingContent;
}
