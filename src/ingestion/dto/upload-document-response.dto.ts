export class UploadDocumentResponseDto {
    chunksCreated: number = 0;

    constructor(chunksCreated: number) {
        this.chunksCreated = chunksCreated;
    }
}
