import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Category, CategoryDocument } from '../schemas/category.schema';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

export interface TreeNode {
  _id: string;
  name: string;
  status: string;
  children: TreeNode[];
}

@Injectable()
export class CategoryService {
  constructor(
    @InjectModel(Category.name) private categoryModel: Model<CategoryDocument>,
  ) {}

  async create(
    createCategoryDto: CreateCategoryDto,
    userId: string,
  ): Promise<CategoryDocument> {
    const { name, parent } = createCategoryDto;

    // Validate name is provided and not empty
    if (!name || name.trim() === '') {
      throw new BadRequestException(
        'Category name is required and cannot be empty',
      );
    }

    if (parent) {
      const parentCategory = await this.categoryModel.findById(parent);
      if (!parentCategory) {
        throw new NotFoundException('Parent category not found');
      }

      if (parentCategory.status === 'inactive') {
        throw new BadRequestException(
          'Cannot create subcategory under inactive parent',
        );
      }
    }

    try {
      const category = new this.categoryModel({
        name: name.trim(),
        parent: parent || null,
        createdBy: userId,
      });

      return await category.save();
    } catch (error: any) {
      if (error.name === 'ValidationError') {
        const messages = Object.values(error.errors).map(
          (err: any) => err.message,
        );
        throw new BadRequestException(messages.join(', '));
      }
      throw error;
    }
  }

  async findAll(userId: string): Promise<TreeNode[]> {
    const categories = await this.categoryModel
      .find({ createdBy: userId })
      .select('_id name status parent')
      .lean()
      .exec();

    return this.buildTree(categories);
  }

  private buildTree(
    categories: any[],
    parentId: Types.ObjectId | null = null,
  ): TreeNode[] {
    return categories
      .filter((cat) => {
        if (parentId === null) {
          return !cat.parent;
        }
        return String(cat.parent) === String(parentId);
      })
      .map((category) => ({
        _id: category._id.toString(),
        name: category.name,
        status: category.status,
        children: this.buildTree(categories, category._id),
      }));
  }

  async findById(id: string, userId: string): Promise<CategoryDocument> {
    const category = await this.categoryModel.findOne({
      _id: new Types.ObjectId(id),
      createdBy: userId,
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    return category;
  }

  // async update(
  //   id: string,
  //   updateCategoryDto: UpdateCategoryDto,
  //   userId: string,
  // ): Promise<CategoryDocument> {
  //   const category = await this.findById(id, userId);

  //   if (updateCategoryDto.parent) {
  //     if (updateCategoryDto.parent.toString() === id) {
  //       throw new BadRequestException('Category cannot be its own parent');
  //     }

  //     const parentCategory = await this.categoryModel.findById(
  //       updateCategoryDto.parent,
  //     );
  //     if (!parentCategory) {
  //       throw new NotFoundException('Parent category not found');
  //     }

  //     // Check for circular reference
  //     if (
  //       await this.wouldCreateCircularReference(
  //         id,
  //         updateCategoryDto.parent.toString(),
  //       )
  //     ) {
  //       throw new BadRequestException('This would create a circular reference');
  //     }
  //   }

  //   if (updateCategoryDto.status === 'inactive') {
  //     // Set all children to inactive
  //     await this.setChildrenInactive(id);
  //   }

  //   Object.assign(category, updateCategoryDto);

  //   try {
  //     return await category.save();
  //   } catch (error: any) {
  //     if (error.name === 'ValidationError') {
  //       const messages = Object.values(error.errors).map((err: any) => err.message);
  //       throw new BadRequestException(messages.join(', '));
  //     }
  //     throw error;
  //   }
  // }

  async update(
    id: string,
    updateCategoryDto: UpdateCategoryDto,
    userId: string,
  ): Promise<CategoryDocument> {
    const category = await this.findById(id, userId);

    // 🔹 Validate parent change
    if (updateCategoryDto.parent) {
      if (updateCategoryDto.parent.toString() === id) {
        throw new BadRequestException('Category cannot be its own parent');
      }

      const parentCategory = await this.categoryModel.findById(
        updateCategoryDto.parent,
      );
      if (!parentCategory) {
        throw new NotFoundException('Parent category not found');
      }

      if (
        await this.wouldCreateCircularReference(
          id,
          updateCategoryDto.parent.toString(),
        )
      ) {
        throw new BadRequestException('This would create a circular reference');
      }
    }

    // 🔹 If parent category status is changed to inactive
    const isDeactivating = updateCategoryDto.status === 'inactive';

    // 🔹 First update the category itself
    Object.assign(category, updateCategoryDto);

    try {
      const saved = await category.save();

      // 🔹 AFTER saving, update all children if needed
      if (isDeactivating) {
        await this.setChildrenInactive(id);
      }

      return saved;
    } catch (error: any) {
      if (error.name === 'ValidationError') {
        const messages = Object.values(error.errors).map(
          (err: any) => err.message,
        );
        throw new BadRequestException(messages.join(', '));
      }
      throw error;
    }
  }

  async delete(id: string, userId: string): Promise<void> {
    const category = await this.findById(id, userId);

    // Get all children
    const children = await this.categoryModel.find({
      parent: new Types.ObjectId(id),
      createdBy: userId,
    });

    // Reassign children to parent
    const parentId = category.parent;
    await this.categoryModel.updateMany(
      { parent: new Types.ObjectId(id), createdBy: userId },
      { parent: parentId },
    );

    // Delete the category
    await this.categoryModel.deleteOne({ _id: new Types.ObjectId(id) });
  }

  // private async setChildrenInactive(categoryId: string): Promise<void> {
  //   const children = await this.categoryModel.find({
  //     parent: new Types.ObjectId(categoryId),
  //   });

  //   console.log("children", children)

  //   for (const child of children) {

  //     console.log("child", child);

  //     if (!child.name) {
  //       console.warn("Skipping category with missing name:", child._id);
  //       continue;
  //     }
  //     await this.categoryModel.updateOne(
  //       { _id: child._id },
  //       { status: 'inactive' },
  //     );

  //     await this.setChildrenInactive(child._id.toString());
  //   }
  // }

  private async setChildrenInactive(categoryId: string): Promise<void> {
    const children = await this.categoryModel.find({
      parent: new Types.ObjectId(categoryId),
    });

    for (const child of children) {
      // Update each child to inactive
      await this.categoryModel.updateOne(
        { _id: child._id },
        { status: 'inactive' },
      );

      // Recursively deactivate deeper levels
      await this.setChildrenInactive(child._id.toString());
    }
  }

  private async wouldCreateCircularReference(
    categoryId: string,
    potentialParentId: string,
  ): Promise<boolean> {
    let current = potentialParentId;

    while (current) {
      if (current === categoryId) {
        return true;
      }

      const category = await this.categoryModel
        .findById(current)
        .select('parent');
      if (!category || !category.parent) {
        break;
      }

      current = category.parent.toString();
    }

    return false;
  }
}
