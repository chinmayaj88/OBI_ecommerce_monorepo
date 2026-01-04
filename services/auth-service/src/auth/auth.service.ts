import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User } from '../entities/user.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { RabbitMQService } from '../common/services/rabbitmq.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly jwtService: JwtService,
    private readonly rabbitMQService: RabbitMQService,
  ) {}

  async register(registerDto: RegisterDto): Promise<AuthResponseDto> {
    // Check if email already exists
    const existingUser = await this.userRepository.findOne({
      where: { email: registerDto.email },
    });

    if (existingUser) {
      throw new ConflictException(
        `User with email ${registerDto.email} already exists`,
      );
    }

    // Hash password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(registerDto.password, saltRounds);

    // Create user (auth-only data)
    const user = this.userRepository.create({
      email: registerDto.email,
      password: hashedPassword,
    });

    const savedUser = await this.userRepository.save(user);

    // EVENT-DRIVEN: Publish UserRegistered event for Customer Service to consume
    // Customer profile will be created asynchronously via event consumption
    // This ensures loose coupling and eventual consistency
    try {
      await this.rabbitMQService.publishUserRegistered(
        savedUser.id,
        savedUser.email,
        registerDto.firstName,
        registerDto.lastName,
        registerDto.phone,
        registerDto.address,
      );
    } catch (error) {
      // Log error but don't fail registration
      // Customer Service will eventually create the profile when it processes the event
      // If event publishing fails, we can implement retry logic or dead letter queue
      console.error('Failed to publish UserRegistered event:', error);
      // Note: In production, consider implementing retry mechanism or alerting
    }

    // Generate JWT token
    const payload = {
      sub: savedUser.id,
      email: savedUser.email,
    };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      userId: savedUser.id,
      email: savedUser.email,
    };
  }

  async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    // Find user by email
    const user = await this.userRepository.findOne({
      where: { email: loginDto.email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Generate JWT token
    const payload = {
      sub: user.id,
      email: user.email,
    };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      userId: user.id,
      email: user.email,
    };
  }

  async validateUser(userId: string): Promise<User | null> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });
    return user || null;
  }
}

