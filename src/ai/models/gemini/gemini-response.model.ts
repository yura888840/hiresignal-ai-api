export class GeiminiResponsePart {
    text: string;
}

export class GeiminiResponseContent {
    parts: GeiminiResponsePart[] = [];
}

export class GeminiResponseCandidate {
    content: GeiminiResponseContent;
}

export class GeminiResponse {
    candidates: GeminiResponseCandidate[] = [];
}