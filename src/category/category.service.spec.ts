import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CategoryService } from './category.service';
import { Category } from '../schemas/category.schema';
import { Types } from 'mongoose';

describe('CategoryService', () => {
  let service: CategoryService;
  let mockCategoryModel: any;

  const mockCategoryId = new Types.ObjectId();
  const mockParentCategoryId = new Types.ObjectId();
  const userId = 'user-123';

  const mockCategory = {
    _id: mockCategoryId,
    name: 'Electronics',
    parent: null,
    status: 'active',
    createdBy: userId,
    save: jest.fn(),
  };

  beforeEach(async () => {
    // Create a proper mock constructor function
    mockCategoryModel = jest.fn();
    mockCategoryModel.findById = jest.fn();
    mockCategoryModel.findOne = jest.fn();
    mockCategoryModel.find = jest.fn();
    mockCategoryModel.updateMany = jest.fn();
    mockCategoryModel.updateOne = jest.fn();
    mockCategoryModel.deleteOne = jest.fn();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoryService,
        {
          provide: getModelToken(Category.name),
          useValue: mockCategoryModel,
        },
      ],
    }).compile();

    service = module.get<CategoryService>(CategoryService);
  });

  describe('create', () => {
    it('should create a new category', async () => {
      const createDto = { name: 'Electronics' };
      const mockNewCategory = {
        ...mockCategory,
        save: jest.fn().mockResolvedValue(mockCategory),
      };

      // Set up the constructor mock
      mockCategoryModel.mockReturnValue(mockNewCategory);

      const result = await service.create(createDto, userId);

      expect(result).toBeDefined();
      expect(mockNewCategory.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException if parent does not exist', async () => {
      const createDto = { name: 'Subcategory', parent: mockParentCategoryId };

      mockCategoryModel.findById.mockResolvedValue(null);

      await expect(service.create(createDto, userId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException if parent is inactive', async () => {
      const createDto = { name: 'Subcategory', parent: mockParentCategoryId };
      const inactiveParent = { ...mockCategory, status: 'inactive' };

      mockCategoryModel.findById.mockResolvedValue(inactiveParent);

      await expect(service.create(createDto, userId)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findAll', () => {
    it('should return categories as tree structure', async () => {
      const categories = [
        {
          _id: mockCategoryId,
          name: 'Electronics',
          status: 'active',
          parent: null,
        },
        {
          _id: new Types.ObjectId(),
          name: 'Phones',
          status: 'active',
          parent: mockCategoryId,
        },
      ];

      mockCategoryModel.find.mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockReturnValue({
            exec: jest.fn().mockResolvedValue(categories),
          }),
        }),
      });

      const result = await service.findAll(userId);

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('update', () => {
    it('should update category status and set children inactive', async () => {
      const updateDto = { status: 'inactive' };
      const childCategory = {
        _id: new Types.ObjectId(),
        parent: mockCategoryId,
      };

      mockCategoryModel.findOne.mockResolvedValue(mockCategory);
      mockCategoryModel.find.mockResolvedValue([childCategory]);
      mockCategoryModel.updateOne.mockResolvedValue({});
      mockCategory.save.mockResolvedValue({ ...mockCategory, ...updateDto });

      const result = await service.update(
        mockCategoryId.toString(),
        updateDto,
        userId,
      );

      expect(result).toBeDefined();
      expect(mockCategory.save).toHaveBeenCalled();
    });

    it('should throw BadRequestException if category is its own parent', async () => {
      const updateDto = { parent: mockCategoryId };

      mockCategoryModel.findOne.mockResolvedValue(mockCategory);

      await expect(
        service.update(mockCategoryId.toString(), updateDto, userId),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('delete', () => {
    it('should delete category and reassign children to parent', async () => {
      const parentId = new Types.ObjectId();
      const categoryToDelete = { ...mockCategory, parent: parentId };
      const children = [{ parent: mockCategoryId }];

      mockCategoryModel.findOne.mockResolvedValue(categoryToDelete);
      mockCategoryModel.find.mockResolvedValue(children);
      mockCategoryModel.updateMany.mockResolvedValue({});
      mockCategoryModel.deleteOne.mockResolvedValue({});

      await service.delete(mockCategoryId.toString(), userId);

      expect(mockCategoryModel.updateMany).toHaveBeenCalledWith(
        { parent: mockCategoryId, createdBy: userId },
        { parent: parentId },
      );
      expect(mockCategoryModel.deleteOne).toHaveBeenCalled();
    });

    it('should throw NotFoundException if category does not exist', async () => {
      mockCategoryModel.findOne.mockResolvedValue(null);

      await expect(
        service.delete(mockCategoryId.toString(), userId),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
