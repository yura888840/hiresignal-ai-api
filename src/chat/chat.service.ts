import { Injectable } from '@nestjs/common';
import { VectorStorageService } from '../vector-storage/vector-storage.service';
import { EmbeddingsService } from '../ai/embeddings.service';
import { AiService } from '../ai/ai.service';

@Injectable()
export class ChatService {
    constructor(
        private readonly storageService: VectorStorageService,
        private readonly embeddingsService: EmbeddingsService,
        private readonly aiService: AiService,
    ) {}

    async generateResponse(request: string): Promise<string> {
        const requestEmbedding =
            await this.embeddingsService.getEmbedding(request);
        // const relevantChunks =
        //     await this.storageService.getRelevantChunks(request);
        const relevantChunks =
            await this.storageService.searchSimilar(requestEmbedding);

        console.log('Question:');
        console.log(request + '\n');

        console.log('Request Embedding:\n');
        console.log(requestEmbedding.join(', ') + '\n');

        console.log('Relevant Chunks:\n');
        relevantChunks.forEach((c) => console.log(c) + '\n\n\n\n');

        const prompt = this.createPrompt(relevantChunks, request);

        return this.aiService.generateResponse(prompt);
    }

    private createPrompt(chunks: string[], request: string): string {
        return `Сгенерируй ответ основываясь только на предоставленном контексте.
Дай только ответ, не упоминай в ответе контекст.
Если не можешь ответить на вопрос, скажи, что у тебя нет информации по данному поводу в твоей базе знаний.

Контекст:
    ${chunks.join('\n\n')}

Конец контекста.

Вопрос:
${request}`;
    }
}
