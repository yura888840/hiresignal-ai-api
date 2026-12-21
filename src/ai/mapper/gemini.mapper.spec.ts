import { GeminiMapper } from './gemini.mapper';

describe('GeminiMapper', () => {
    const mapper = new GeminiMapper();

    it('maps the message to a single Gemini content part', () => {
        expect(
            mapper.mapToGeminiRequest({ message: 'Привіт, Gemini!' }),
        ).toEqual({
            contents: [{ parts: [{ text: 'Привіт, Gemini!' }] }],
        });
    });

    it('preserves an empty message in the request', () => {
        expect(mapper.mapToGeminiRequest({ message: '' })).toEqual({
            contents: [{ parts: [{ text: '' }] }],
        });
    });

    it('maps the first part of the first response candidate', () => {
        const response = {
            candidates: [
                {
                    content: {
                        parts: [{ text: 'first' }, { text: 'second part' }],
                    },
                },
                { content: { parts: [{ text: 'second candidate' }] } },
            ],
        };

        expect(mapper.mapGeminiResponseToDto(response).message).toBe('first');
    });

    it('leaves the message undefined when there are no candidates', () => {
        expect(
            mapper.mapGeminiResponseToDto({ candidates: [] }).message,
        ).toBeUndefined();
    });

    it('leaves the message undefined when the first candidate has no parts', () => {
        const response = {
            candidates: [
                { content: { parts: [] } },
                { content: { parts: [{ text: 'later candidate' }] } },
            ],
        };

        expect(mapper.mapGeminiResponseToDto(response).message).toBeUndefined();
    });

    it.each(['Привіт, Gemini!', ''])(
        'maps message %p to an embedding request',
        (message) => {
            expect(mapper.mapToGeminiEmbeddingRequest(message)).toMatchObject({
                model: 'models/gemini-embedding-001',
                content: { parts: [{ text: message }] },
            });
        },
    );

    it('maps the embedding values from the response', () => {
        const response = {
            embedding: { values: [0.1, -0.2] },
        };

        expect(mapper.mapGeminiEmbeddingResponseToDto(response)).toEqual([
            0.1, -0.2,
        ]);
    });

    it('returns an empty array when the embedding has no values', () => {
        expect(
            mapper.mapGeminiEmbeddingResponseToDto({ embedding: {} }),
        ).toEqual([]);
    });

    it('preserves an empty embedding vector', () => {
        expect(
            mapper.mapGeminiEmbeddingResponseToDto({
                embedding: { values: [] },
            }),
        ).toEqual([]);
    });
});
