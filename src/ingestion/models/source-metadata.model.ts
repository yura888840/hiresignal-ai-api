export class SourceMetadata {
    constructor(documentName: string, pageNumber?: number) {
        this.documentName = documentName;
        if (pageNumber !== undefined) {
            this.pageNumber = pageNumber;
        }
    }

    documentName: string;
    pageNumber?: number;
}
