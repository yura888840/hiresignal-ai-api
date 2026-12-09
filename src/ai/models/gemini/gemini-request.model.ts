export class GeminiPart {
  text: string;
}

export class GeminiContent {
  parts: GeminiPart[] = [];
}

export class GeminiRequest {
  contents: GeminiContent[] = [];
}
