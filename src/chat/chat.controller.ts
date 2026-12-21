import { Controller, Post, Body, HttpStatus, HttpCode } from '@nestjs/common';
import { AiChatRequestDto } from './dto/ai-chat-request.dto';
import { ChatService } from './chat.service';

@Controller('chat')
export class ChatController {
    constructor(private readonly chatService: ChatService) {}

    @Post()
    // @Public()
    @HttpCode(HttpStatus.OK)
    async askAi(@Body() chatRequestDto: AiChatRequestDto): Promise<string> {
        return this.chatService.generateResponse(chatRequestDto.message);
    }
}
