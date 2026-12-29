import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { TodosService } from './todos.service.js';
import { CreateTodoDto } from './dto/create-todo.dto.js';
import { UpdateTodoDto } from './dto/update-todo.dto.js';
import { HistoryEntry, Todo } from './interfaces/todo.interface.js';

@Controller('todos')
export class TodosController {
  constructor(private readonly todosService: TodosService) {}

  @Get()
  findAll(): Promise<Todo[]> {
    return this.todosService.findAll();
  }

  @Post()
  create(@Body() createTodoDto: CreateTodoDto): Promise<Todo> {
    return this.todosService.create(createTodoDto);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  removeCompleted(@Query('completed') completed?: string): Promise<void> {
    if (completed !== 'true') {
      throw new BadRequestException(
        'Specify ?completed=true to bulk-delete completed tasks',
      );
    }
    return this.todosService.removeCompleted();
  }

  @Get('history')
  findHistory(): Promise<HistoryEntry[]> {
    return this.todosService.findHistory();
  }

  @Delete('history')
  @HttpCode(HttpStatus.NO_CONTENT)
  clearHistory(): Promise<void> {
    return this.todosService.clearHistory();
  }

  @Post('restore/:historyId')
  restoreFromHistory(@Param('historyId') historyId: string): Promise<Todo> {
    return this.todosService.restoreFromHistory(historyId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateTodoDto: UpdateTodoDto,
  ): Promise<Todo> {
    return this.todosService.update(id, updateTodoDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.todosService.remove(id);
  }
}

