
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { ListTasksQueryDto } from './dto/list-tasks-query.dto.js';

import {
  dateStringToDate,
  mapTask,
  taskFields,
  taskWithOwnerFields,
  TaskResponse,
} from './task.mapper.js';

type Viewer = { id: string; role: Role };

// Escape SQL LIKE special characters so they are searched literally.
function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateTaskDto, userId: string): Promise<TaskResponse> {
    const task = await this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description ?? null,
        status: dto.status,
        dueDate: dateStringToDate(dto.dueDate),
        userId,
      },
      select: taskFields,
    });

    return mapTask(task);
  }

  async findAll(query: ListTasksQueryDto, viewer: Viewer) {
    if (query.scope === 'all' && viewer.role !== Role.ADMIN) {
      throw new ForbiddenException('Only admins can view all tasks');
    }

    const search = query.search
      ? escapeLikePattern(query.search)
      : undefined;

    const where: Prisma.TaskWhereInput = {
      ...(query.scope === 'mine' ? { userId: viewer.id } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              {
                title: {
                  contains: search,
                  mode: 'insensitive',
                },
              },
              {
                description: {
                  contains: search,
                  mode: 'insensitive',
                },
              },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.TaskOrderByWithRelationInput[] = [
      { [query.sortBy]: query.order },
      { id: 'asc' },
    ];

    if (query.sortBy === 'dueDate') {
      orderBy[0] = {
        dueDate: {
          sort: query.order,
          nulls: 'last',
        },
      };
    }

    const select =
      query.scope === 'all' ? taskWithOwnerFields : taskFields;

    const [tasks, total] = await this.prisma.$transaction([
      this.prisma.task.findMany({
        where,
        orderBy,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select,
      }),
      this.prisma.task.count({ where }),
    ]);

    return {
      data: tasks.map(mapTask),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages:
          total === 0 ? 0 : Math.ceil(total / query.limit),
      },
    };
  }

  async update(
    id: string,
    dto: UpdateTaskDto,
    viewer: Viewer,
  ): Promise<TaskResponse> {
    if (
      dto.title === undefined &&
      dto.description === undefined &&
      dto.status === undefined &&
      dto.dueDate === undefined
    ) {
      throw new BadRequestException(
        'At least one task field is required',
      );
    }

    await this.assertAccess(id, viewer);

    const task = await this.prisma.task.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description }
          : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.dueDate !== undefined
          ? { dueDate: dateStringToDate(dto.dueDate) }
          : {}),
      },
      select: taskFields,
    });

    return mapTask(task);
  }

  async remove(id: string, viewer: Viewer): Promise<void> {
    await this.assertAccess(id, viewer);

    await this.prisma.task.delete({
      where: { id },
    });
  }

  private async assertAccess(
    id: string,
    viewer: Viewer,
  ): Promise<void> {
    if (viewer.role === Role.ADMIN) {
      const exists = await this.prisma.task.findUnique({
        where: { id },
        select: { id: true },
      });

      if (!exists) {
        throw new NotFoundException('Task not found');
      }

      return;
    }

    const task = await this.prisma.task.findFirst({
      where: {
        id,
        userId: viewer.id,
      },
      select: { id: true },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }
  }
}
