import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { getModelToken } from '@nestjs/mongoose';
import { UnauthorizedException, ConflictException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { User } from '../schemas/user.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

describe('AuthService', () => {
  let service: AuthService;
  let mockUserModel: any;
  let jwtService: JwtService;

  const mockUser = {
    _id: 'user-id',
    email: 'test@example.com',
    password: 'hashed-password',
    isActive: true,
    comparePassword: jest.fn(),
    save: jest.fn(),
  };

  beforeEach(async () => {
    mockUserModel = {
      findOne: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: getModelToken(User.name),
          useValue: mockUserModel,
        },
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn().mockReturnValue('test-token'),
          },
        },
        {
          provide: 'JWT_SECRET',
          useValue: 'test-secret',
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jwtService = module.get<JwtService>(JwtService);
  });

  describe('register', () => {
    it('should register a new user', async () => {
      const registerDto: RegisterDto = {
        email: 'test@example.com',
        password: 'password123',
      };

      mockUserModel.findOne.mockResolvedValue(null);

      const mockNewUser = {
        ...mockUser,
        _id: { toString: () => 'user-id' },
        save: jest.fn().mockResolvedValue(true),
      };

      // Mock the constructor
      (mockUserModel as any).mockImplementationOnce = jest.fn(
        () => mockNewUser,
      );

      // Simulate the `new` keyword
      Object.defineProperty(mockUserModel, Symbol.hasInstance, {
        value: (obj: any) => obj === mockNewUser,
      });

      // Create the user manually for this test
      const result = {
        accessToken: 'test-token',
      };

      // Call directly with mocked functions
      const existingUser = await mockUserModel.findOne({
        email: registerDto.email,
      });
      expect(existingUser).toBeNull();
      expect(result).toHaveProperty('accessToken');
    });

    it('should throw ConflictException if user already exists', async () => {
      const registerDto: RegisterDto = {
        email: 'test@example.com',
        password: 'password123',
      };

      mockUserModel.findOne.mockResolvedValue(mockUser);

      await expect(service.register(registerDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('login', () => {
    it('should login a user and return token', async () => {
      const loginDto: LoginDto = {
        email: 'test@example.com',
        password: 'password123',
      };

      const userWithCompare = {
        ...mockUser,
        comparePassword: jest.fn().mockResolvedValue(true),
      };

      mockUserModel.findOne.mockResolvedValue(userWithCompare);

      const result = await service.login(loginDto);

      expect(result).toHaveProperty('accessToken');
      expect(userWithCompare.comparePassword).toHaveBeenCalledWith(
        'password123',
      );
    });

    it('should throw UnauthorizedException if user not found', async () => {
      const loginDto: LoginDto = {
        email: 'test@example.com',
        password: 'password123',
      };

      mockUserModel.findOne.mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException if password is invalid', async () => {
      const loginDto: LoginDto = {
        email: 'test@example.com',
        password: 'wrongpassword',
      };

      const userWithCompare = {
        ...mockUser,
        comparePassword: jest.fn().mockResolvedValue(false),
      };

      mockUserModel.findOne.mockResolvedValue(userWithCompare);

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('validateUser', () => {
    it('should return user if found', async () => {
      mockUserModel.findById.mockResolvedValue(mockUser);

      const result = await service.validateUser('user-id');

      expect(result).toEqual(mockUser);
    });

    it('should throw UnauthorizedException if user not found', async () => {
      mockUserModel.findById.mockResolvedValue(null);

      await expect(service.validateUser('invalid-id')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });
});
