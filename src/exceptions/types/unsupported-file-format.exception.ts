import { HttpException, HttpStatus } from '@nestjs/common';

export class UnsupportedFileFormatException extends HttpException {
    constructor(fileFormat: string) {
        super(`${fileFormat} is not supported`, HttpStatus.BAD_REQUEST);
    }
}
