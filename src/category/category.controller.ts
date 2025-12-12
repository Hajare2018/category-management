import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { CategoryService, TreeNode } from './category.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Controller('category')
@UseGuards(AuthGuard('jwt'))
export class CategoryController {
  constructor(private categoryService: CategoryService) {}

  @Post()
  async create(
    @Body() createCategoryDto: CreateCategoryDto,
    @Request() req: any,
  ): Promise<any> {
    return this.categoryService.create(createCategoryDto, req.user.sub);
  }

  @Get()
  async findAll(@Request() req: any): Promise<TreeNode[]> {
    return this.categoryService.findAll(req.user.sub);
  }

  @Get(':id')
  async findById(@Param('id') id: string, @Request() req: any): Promise<any> {
    return this.categoryService.findById(id, req.user.sub);
  }

  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
    @Request() req: any,
  ): Promise<any> {
    return this.categoryService.update(id, updateCategoryDto, req.user.sub);
  }

  @Delete(':id')
  async delete(
    @Param('id') id: string,
    @Request() req: any,
  ): Promise<{ message: string }> {
    await this.categoryService.delete(id, req.user.sub);
    return { message: 'Category deleted successfully' };
  }
}
