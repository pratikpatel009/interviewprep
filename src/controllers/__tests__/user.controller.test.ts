```typescript
import { Request, Response, NextFunction } from "express";
import bcrypt from "bcrypt";
import User, { IUser } from "../models/user.model";
import ApiError from "../utils/apiError";
import { signup, loginUser } from "../controllers/user.controller";
import { ApiResponse } from "../utils/apiResponse";
import mongoose from "mongoose";

// Mocking the necessary modules and functions
jest.mock("../models/user.model");
jest.mock("../utils/apiError");
jest.mock("../utils/catchAsync", () => (fn: any) => (req: Request, res: Response, next: NextFunction) => fn(req, res, next).catch(next));
jest.mock("../utils/apiResponse");
jest.mock("bcrypt");

describe("User Controller", () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockRequest = {};
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      cookie: jest.fn().mockReturnThis(),
    };
    mockNext = jest.fn();
  });

  describe("signup", () => {
    it("should return 403 if any required field is missing", async () => {
      mockRequest.body = { name: "Test User", email: "test@example.com" };

      await signup(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        message: "All fields are required",
      });
    });

    it("should return 400 if user already exists", async () => {
      mockRequest.body = {
        name: "Test User",
        email: "test@example.com",
        password: "password123",
        mobile: "1234567890",
      };

      (User.findOne as jest.Mock).mockResolvedValueOnce({});

      await signup(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        message: "User already exists",
      });
    });

    it("should create a new user and return 201 with user data", async () => {
      mockRequest.body = {
        name: "Test User",
        email: "test@example.com",
        password: "password123",
        mobile: "1234567890",
      };

      const mockNewUser = {
        _id: "someUserId",
        name: "Test User",
        email: "test@example.com",
        mobile: "1234567890",
      };

      (User.findOne as jest.Mock).mockResolvedValueOnce(null);
      (User.create as jest.Mock).mockResolvedValueOnce(mockNewUser);
      (User.findById as jest.Mock).mockResolvedValueOnce(mockNewUser);

      await signup(mockRequest as Request, mockResponse as Response, mockNext);

      expect(User.create).toHaveBeenCalledWith({
        name: "Test User",
        email: "test@example.com",
        password: "password123",
        mobile: "1234567890",
      });
      expect(mockResponse.status).toHaveBeenCalledWith(201);
    });
  });

  describe("loginUser", () => {
    it("should throw ApiError if email is missing", async () => {
      mockRequest.body = { password: "password123" };

      await expect(loginUser(mockRequest as Request, mockResponse as Response, mockNext)).rejects.toThrow(ApiError);
      expect(ApiError).toHaveBeenCalledWith(" email is required", 400);
    });

    it("should throw ApiError if user does not exist", async () => {
      mockRequest.body = { email: "test@example.com", password: "password123" };
      (User.findOne as jest.Mock).mockResolvedValueOnce(null);

      await expect(loginUser(mockRequest as Request, mockResponse as Response, mockNext)).rejects.toThrow(ApiError);
      expect(ApiError).toHaveBeenCalledWith("User does not exist", 404);
    });

    it("should throw ApiError if password is invalid", async () => {
      mockRequest.body = { email: "test@example.com", password: "password123" };
      const mockUser = {
        _id: "someUserId",
        email: "test@example.com",
        isPasswordCorrect: jest.fn().mockResolvedValue(false),
        generateAccessToken: jest.fn().mockReturnValue("mockAccessToken"),
      };
      (User.findOne as jest.Mock).mockResolvedValueOnce(mockUser);

      await expect(loginUser(mockRequest as Request, mockResponse as Response, mockNext)).rejects.toThrow(ApiError);
      expect(ApiError).toHaveBeenCalledWith("Invalid user password", 401);
    });

    it("should login user successfully and return access token", async () => {
      mockRequest.body = { email: "test@example.com", password: "password123" };
      const mockUser = {
        _id: "someUserId",
        email: "test@example.com",
        isPasswordCorrect: jest.fn().mockResolvedValue(true),
        generateAccessToken: jest.fn().mockReturnValue("mockAccessToken"),
      };
      (User.findOne as jest.Mock).mockResolvedValueOnce(mockUser);
      (User.findById as jest.Mock).mockResolvedValueOnce({
        _id: "someUserId",
        email: "test@example.com",
      });

      await loginUser(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.cookie).toHaveBeenCalledWith("accessToken", undefined, {
        httpOnly: true,
        secure: true,
      });
    });
  });
});
```