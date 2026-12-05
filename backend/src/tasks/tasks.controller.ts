import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { PublicUser } from '../users/user.select.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { ListTasksQueryDto } from './dto/list-tasks-query.dto.js';
import { TasksService } from './tasks.service.js';

@ApiTags('tasks')
@ApiBearerAuth()
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post() @ApiOperation({ summary: 'Create a task' }) @ApiResponse({ status: 401 })
  create(@Body() dto: CreateTaskDto, @CurrentUser() user: PublicUser) { return this.tasksService.create(dto, user.id); }

  @Get() @ApiOperation({ summary: 'List tasks' }) @ApiResponse({ status: 401 }) @ApiResponse({ status: 403 })
  findAll(@Query() query: ListTasksQueryDto, @CurrentUser() user: PublicUser) { return this.tasksService.findAll(query, user); }

  @Put(':id') @ApiOperation({ summary: 'Partially update a task' }) @ApiResponse({ status: 400 }) @ApiResponse({ status: 401 }) @ApiResponse({ status: 404 })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateTaskDto, @CurrentUser() user: PublicUser) { return this.tasksService.update(id, dto, user); }

  @Delete(':id') @HttpCode(204) @ApiOperation({ summary: 'Delete a task' }) @ApiResponse({ status: 401 }) @ApiResponse({ status: 404 })
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: PublicUser): Promise<void> { return this.tasksService.remove(id, user); }
}
