## Стратегия чанкинга

В проекте планируется помощник по заполнению резюме (вакансии )

Я планирую загружать документы - переменной длины.
Инструкции к сайту. Одна может быть большой, другая меньше.

Ну и - какие- то статьи относительно большого размера - о резюме, правильности заполнения резюме, а так же вакансии

Один раздел может быть больше другого.

Выбранная стратегия : 
Фиксированный размер с overlap

## Setup

Copy `.env example` into `.env`.

Adjust Gemini API keys. To obtain Gemini API key, please visit: https://aistudio.google.com/api-keys

To obtain OpenAI API key, please visit : https://platform.openai.com/settings/organization/api-keys

```
npm install
```

Than
```
npm run start:dev
```
to run project in dev mode

## Vector search

Configure `QDRANT_URL`, `KNOWLEDGE_DB_COLLECTION_NAME`, and `TOP_K_VALUE`
(a positive integer). For scored search the collection must already exist and
use vectors compatible with the supplied embedding.

`VectorStorageService.getRelevantChunks(text)` remains the text-based search.
For an existing numeric embedding, inject `QdrantClient` from
`src/vector-storage/clients/qdrant.client` via `VectorStorageModule` and call
`search(embedding: number[]): Promise<SearchResponseDto>`. It returns
`{ chunks: [{ chunk: string, score: number }] }` in Qdrant's result order,
including an empty array when there are no matches. The client queries the
default vector and reads the `content` payload stored by `QdrantVectorStore`.
HTTP failures and malformed responses reject the promise.
