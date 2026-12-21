import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { DatabaseService } from '../database/database.service';
import { MailService } from '../mail/mail.service';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private db: DatabaseService,
    private mail: MailService,
  ) {}

  async validateUser(
    email: string,
    pass: string,
    username?: string,
  ): Promise<any> {
    const user = await this.usersService.findByEmail(email);
    if (user && (await bcrypt.compare(pass, user.passwordHash))) {
      // If username provided and user already has a username, verify match
      if (
        username &&
        user.username &&
        user.username.toLowerCase() !== username.toLowerCase()
      ) {
        return null;
      }
      const { passwordHash, ...result } = user;
      return result;
    }
    return null;
  }

  async login(user: any) {
    const payload = { email: user.email, sub: user.id, role: user.role };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        profile: user.profile,
      },
    };
  }

  async checkEmailAvailability(email: string) {
    const cleanEmail = email.trim().toLowerCase();
    const existingUser = await this.usersService.findByEmail(cleanEmail);
    return { registered: !!existingUser };
  }

  async sendVerificationCode(email: string) {
    const cleanEmail = email.trim().toLowerCase();
    const existingUser = await this.usersService.findByEmail(cleanEmail);

    if (!existingUser) {
      throw new BadRequestException(
        'Email is not registered. Please register first.',
      );
    }

    if (existingUser.isVerified) {
      throw new BadRequestException(
        'Email is already verified. Please log in instead.',
      );
    }

    await this.generateAndSendVerificationToken(
      existingUser.id,
      existingUser.email,
    );
    return {
      sent: true,
      message: 'Verification code sent to your email address.',
    };
  }

  async register(data: any) {
    const cleanEmail = data.email.trim().toLowerCase();
    const existingUser = await this.usersService.findByEmail(cleanEmail);

    if (existingUser) {
      throw new ConflictException(
        'Email is already registered. Please use a different email or log in.',
      );
    }

    // Create user unverified — email verification required before login
    const user = await this.usersService.create({
      ...data,
      email: cleanEmail,
      isVerified: false,
    });

    // Generate and send verification OTP
    await this.generateAndSendVerificationToken(user.id, user.email);

    return {
      registered: true,
      message:
        'Account created successfully. Please check your email to verify your account.',
      requiresVerification: true,
    };
  }

  private async generateAndSendVerificationToken(
    userId: string,
    email: string,
    type: string = 'VERIFY_EMAIL',
  ) {
    // Rate limit check
    const recentToken = await this.db.token.findFirst({
      where: { userId, type },
      orderBy: { createdAt: 'desc' },
    });

    if (recentToken) {
      const diffMs = new Date().getTime() - recentToken.createdAt.getTime();
      if (diffMs < 60000) {
        // 60 seconds
        throw new BadRequestException(
          'Please wait 60 seconds before requesting a new code.',
        );
      }
    }

    // Secure OTP Generation
    const otp = crypto.randomInt(100000, 999999).toString();
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 15); // Valid for 15 mins

    // Hash the OTP
    const hashedOtp = await bcrypt.hash(otp, 10);

    // Clear existing verification tokens for this user and type
    await this.db.token.deleteMany({
      where: { userId, type },
    });

    // Save token hash to DB
    await this.db.token.create({
      data: {
        userId,
        token: hashedOtp, // Only store the hash
        type,
        expiresAt,
      },
    });

    // Send the plaintext token to the user
    if (type === 'RESET_PASSWORD') {
      await this.mail.sendPasswordResetEmail(email, otp);
    } else {
      await this.mail.sendVerificationEmail(email, otp);
    }
  }

  async verifyEmail(email: string, token: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) throw new BadRequestException('User not found');

    const dbToken = await this.db.token.findFirst({
      where: {
        userId: user.id,
        type: 'VERIFY_EMAIL',
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!dbToken) {
      throw new BadRequestException('Invalid verification code');
    }

    if (new Date() > dbToken.expiresAt) {
      throw new BadRequestException('Verification code expired');
    }

    // Compare provided token with hashed token in DB
    const isMatch = await bcrypt.compare(token, dbToken.token);
    if (!isMatch) {
      throw new BadRequestException('Invalid verification code');
    }

    // Mark as verified
    await this.db.user.update({
      where: { id: user.id },
      data: { isVerified: true },
    });

    // Delete token
    await this.db.token.delete({ where: { id: dbToken.id } });

    // Generate JWT and return
    return this.login(await this.usersService.findByEmail(email));
  }

  async resendVerificationCode(email: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      // Don't throw error to prevent email enumeration, just return silently
      return { success: true };
    }

    if (user.isVerified) {
      throw new BadRequestException('User is already verified');
    }

    await this.generateAndSendVerificationToken(user.id, user.email);
    return { success: true, message: 'Verification code sent' };
  }

  async forgotPassword(email: string) {
    const cleanEmail = email.trim().toLowerCase();
    const user = await this.usersService.findByEmail(cleanEmail);

    if (!user) {
      // Don't throw to prevent email enumeration
      return {
        userRegistered: false,
        message: 'If this email is registered, a reset code has been sent.',
      };
    }

    await this.generateAndSendVerificationToken(
      user.id,
      user.email,
      'RESET_PASSWORD',
    );
    return {
      userRegistered: true,
      message: 'Password reset code sent to your email address.',
    };
  }

  async verifyResetCode(email: string, code: string) {
    const cleanEmail = email.trim().toLowerCase();
    const user = await this.usersService.findByEmail(cleanEmail);
    if (!user) throw new BadRequestException('User not found');

    const dbToken = await this.db.token.findFirst({
      where: {
        userId: user.id,
        type: 'RESET_PASSWORD',
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!dbToken) {
      throw new BadRequestException('Invalid reset code');
    }

    if (new Date() > dbToken.expiresAt) {
      throw new BadRequestException('Reset code expired');
    }

    const isMatch = await bcrypt.compare(code, dbToken.token);
    if (!isMatch) {
      throw new BadRequestException('Invalid reset code');
    }

    // Delete token after successful verification
    await this.db.token.delete({ where: { id: dbToken.id } });

    return { verified: true, userId: user.id, email: user.email };
  }

  async resetPassword(userId: string, newPassword: string) {
    const user = await this.usersService.findById(userId);
    if (!user) throw new BadRequestException('User not found');

    if (newPassword.length < 6) {
      throw new BadRequestException('Password must be at least 6 characters.');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await this.db.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    return { success: true, message: 'Password reset successfully.' };
  }
}
