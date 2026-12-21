export class SearchResultDto {
    chunk: string;
    score: number;
}

export class SearchResponseDto {
    chunks: SearchResultDto[];
}
