import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { AskAiRequestDto } from './dto/ask-ai-request.dto';
import { AiService } from './ai.service';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('chat')
  @HttpCode(HttpStatus.OK)
  async chat(@Body() aiChatRequestDto: AskAiRequestDto): Promise<string> {
    return (await this.aiService.requestModel(aiChatRequestDto)).message;
  }
}
