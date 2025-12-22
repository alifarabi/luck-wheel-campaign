import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Inject,
  BadRequestException,
  UseGuards,
  Req,
  Query,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import { RegisterUserDto, LoginUserDto } from '@app/contracts';
import { JwtAuthGuard } from './jwt-auth.guard';
import { UserId } from './user-id.decorator';

@ApiTags('gateway')
@ApiBearerAuth()
@Controller('api')
@UseGuards(ThrottlerGuard)
export class GatewayController {
  constructor(
    @Inject('AUTH_SERVICE')
    private authService: ClientProxy,
    @Inject('USER_SERVICE')
    private userService: ClientProxy,
    @Inject('PURCHASE_SERVICE')
    private purchaseService: ClientProxy,
    @Inject('POINTS_SERVICE')
    private pointsService: ClientProxy,
    @Inject('WHEEL_SERVICE')
    private wheelService: ClientProxy,
  ) {}

  // ============== AUTH ENDPOINTS ==============

  @ApiTags('auth')
  @Post('auth/register')
  @ApiOperation({ summary: 'Register a new user' })
  @ApiBody({ type: RegisterUserDto })
  @ApiResponse({ status: 201, description: 'User successfully registered' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async register(@Body() dto: RegisterUserDto) {
    try {
      const result = await firstValueFrom(
        this.authService.send({ cmd: 'register' }, dto),
      );

      // Points are automatically initialized via user.registered event → Points service
      return result;
    } catch (error) {
      const message = (error as Error)?.message || 'Registration failed';
      throw new BadRequestException(message);
    }
  }

  @ApiTags('auth')
  @Post('auth/login')
  @ApiOperation({ summary: 'Login user' })
  @ApiBody({ type: LoginUserDto })
  @ApiResponse({ status: 200, description: 'Login successful' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async login(@Body() dto: LoginUserDto) {
    try {
      console.log('Gateway: Sending login request with dto:', dto);
      const result = await firstValueFrom(
        this.authService.send({ cmd: 'login' }, dto),
      );
      console.log('Gateway: Received login response:', result);
      return result;
    } catch (error) {
      console.error('Gateway: Login error:', error);
      throw new BadRequestException('Invalid credentials');
    }
  }

  @ApiTags('auth')
  @Get('auth/me')
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({ status: 200, description: 'User profile retrieved' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseGuards(JwtAuthGuard)
  async getMe(@Req() _req: any, @UserId() userId: string) {
    if (!userId) {
      throw new BadRequestException('user_id missing from token');
    }
    return firstValueFrom(
      this.userService.send({ cmd: 'getProfile' }, { userId }),
    );
  }

  // ============== USER ENDPOINTS ==============

  @ApiTags('user')
  @Get('user/:id/profile')
  @ApiOperation({ summary: 'Get user profile' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({ status: 200, description: 'User profile retrieved' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUserProfile(@Param('id') userId: string) {
    return firstValueFrom(
      this.userService.send({ cmd: 'getProfile' }, { userId }),
    );
  }

  // ============== PURCHASE ENDPOINTS ==============

  @ApiTags('purchase')
  @Throttle({ default: { limit: 10, ttl: 60000 } }) // 10 purchases per minute
  @Post('purchase/create')
  @ApiOperation({ summary: 'Create a purchase order' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        amount: { type: 'number', example: 250000 },
        description: { type: 'string', example: 'Test purchase' },
      },
      required: ['amount'],
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Purchase order created successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseGuards(JwtAuthGuard)
  async createPurchase(
    @Req() _req: any,
    @UserId() userId: string,
    @Body() body: { amount: number; description?: string },
  ) {
    if (!userId) {
      throw new BadRequestException('user_id missing from token');
    }

    if (!body.amount || body.amount <= 0) {
      throw new BadRequestException('Valid amount is required');
    }

    return firstValueFrom(
      this.purchaseService.send(
        { cmd: 'purchase.createOrder' },
        { userId, amount: body.amount },
      ),
    );
  }

  @ApiTags('purchase')
  @Get('purchase/:orderId')
  @ApiOperation({ summary: 'Get order details' })
  @ApiParam({ name: 'orderId', description: 'Order ID' })
  @ApiResponse({ status: 200, description: 'Order details retrieved' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  @UseGuards(JwtAuthGuard)
  async getOrder(@Param('orderId') orderId: string) {
    const result = await firstValueFrom(
      this.purchaseService.send({ cmd: 'purchase.getOrder' }, { orderId }),
    );

    if (!result) {
      throw new BadRequestException('Order not found');
    }

    return result;
  }

  @ApiTags('purchase')
  @Get('purchase/history/me')
  @ApiOperation({ summary: 'Get purchase history for current user' })
  @ApiResponse({ status: 200, description: 'Purchase history retrieved' })
  @UseGuards(JwtAuthGuard)
  async getPurchaseHistory(@Req() _req: any, @UserId() userId: string) {
    if (!userId) {
      throw new BadRequestException('user_id missing from token');
    }

    return firstValueFrom(
      this.purchaseService.send({ cmd: 'purchase.getHistory' }, { userId }),
    );
  }

  @ApiTags('purchase')
  @Post('purchase/mock-confirm')
  @ApiOperation({
    summary: 'Mock payment confirmation (for testing)',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        orderId: { type: 'string' },
        token: { type: 'string' },
        status: { type: 'string', enum: ['success', 'failure'] },
      },
      required: ['orderId', 'token', 'status'],
    },
  })
  @ApiResponse({ status: 200, description: 'Payment processed' })
  async mockConfirmPayment(
    @Body() body: { orderId: string; token: string; status: string },
  ) {
    if (!body.orderId || !body.token || !body.status) {
      throw new BadRequestException('orderId, token, and status are required');
    }

    if (body.status === 'success') {
      return firstValueFrom(
        this.purchaseService.send(
          { cmd: 'purchase.verifyPayment' },
          { orderId: body.orderId, paymentToken: body.token },
        ),
      );
    } else if (body.status === 'failure') {
      return firstValueFrom(
        this.purchaseService.send(
          { cmd: 'purchase.failPayment' },
          { orderId: body.orderId, paymentToken: body.token },
        ),
      );
    } else {
      throw new BadRequestException('Invalid status');
    }
  }

  @ApiTags('purchase')
  @Get('purchase/:id/history')
  @ApiOperation({ summary: 'Get purchase history' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({ status: 200, description: 'Purchase history retrieved' })
  async getLegacyPurchaseHistory(@Param('id') userId: string) {
    return firstValueFrom(
      this.purchaseService.send({ cmd: 'purchase.getHistory' }, { userId }),
    );
  }

  @ApiTags('purchase')
  @Post('payments/verify')
  @ApiOperation({ summary: 'Verify payment from payment gateway' })
  @ApiResponse({
    status: 200,
    description: 'Payment verified and points added',
  })
  @ApiResponse({ status: 400, description: 'Payment verification failed' })
  async verifyPayment(
    @Body('userId') userId: string,
    @Body('orderId') orderId: string,
    @Body('transactionId') transactionId: string,
    @Body('amount') amount: number,
  ) {
    // Legacy endpoint - kept for backward compatibility
    // Verify payment with purchase service
    const verifyResult = await firstValueFrom(
      this.purchaseService.send(
        { cmd: 'verifyPayment' },
        { userId, orderId, transactionId, amount },
      ),
    );

    // If payment verified, add points to user via points service
    if (verifyResult.success) {
      const pointsToAdd = Math.floor(amount / 1000); // 1 point per 1000 currency

      await firstValueFrom(
        this.pointsService.send(
          { cmd: 'addPoints' },
          {
            userId,
            points: pointsToAdd,
            type: 'purchase',
            description: `Purchase points for order ${orderId}`,
          },
        ),
      );

      // Get updated balance
      const balance = await firstValueFrom(
        this.pointsService.send({ cmd: 'getMe' }, { userId }),
      );

      return {
        success: true,
        message: 'Payment verified successfully',
        pointsAdded: pointsToAdd,
        totalBalance: balance.balance,
      };
    }

    return verifyResult;
  }

  // ============== POINTS ENDPOINTS ==============

  @ApiTags('points')
  @Get('points/me')
  @ApiOperation({ summary: 'Get current user points balance' })
  @ApiResponse({ status: 200, description: 'Points balance retrieved' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseGuards(JwtAuthGuard)
  async getPointsMe(@Req() _req: any, @UserId() userId: string) {
    if (!userId) {
      throw new BadRequestException('user_id missing from token');
    }
    return firstValueFrom(
      this.pointsService.send({ cmd: 'getMe' }, { userId }),
    );
  }

  @ApiTags('points')
  @Get('points/history')
  @ApiOperation({ summary: 'Get current user points transaction history' })
  @ApiResponse({ status: 200, description: 'Points history retrieved' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseGuards(JwtAuthGuard)
  async getPointsHistory(
    @Req() _req: any,
    @UserId() userId: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    if (!userId) {
      throw new BadRequestException('user_id missing from token');
    }
    return firstValueFrom(
      this.pointsService.send({ cmd: 'getHistory' }, { userId, skip, take }),
    );
  }

  // ============== WHEEL ENDPOINTS ==============

  @ApiTags('wheel')
  @Throttle({ default: { limit: 10, ttl: 60000 } }) // 10 spins per minute
  @Post('wheel/spin')
  @ApiOperation({ summary: 'Spin the wheel' })
  @ApiResponse({ status: 200, description: 'Spin completed successfully' })
  @ApiResponse({
    status: 400,
    description: 'Bad request or insufficient points',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseGuards(JwtAuthGuard)
  async wheelSpin(@Req() _req: any, @UserId() userId: string) {
    if (!userId) {
      throw new BadRequestException('user_id missing from token');
    }

    try {
      const result = await firstValueFrom(
        this.wheelService.send({ cmd: 'wheel.spin' }, { userId }),
      );

      // Check if result contains an error
      if (result && 'error' in result) {
        throw new BadRequestException(result.error);
      }

      return result;
    } catch (error) {
      // Handle both structured errors and raw exceptions
      const message = error?.message || 'Failed to spin wheel';
      throw new BadRequestException(message);
    }
  }

  @ApiTags('wheel')
  @Get('wheel/history')
  @ApiOperation({ summary: 'Get user wheel spin history' })
  @ApiResponse({ status: 200, description: 'Wheel history retrieved' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseGuards(JwtAuthGuard)
  async wheelHistory(
    @Req() _req: any,
    @UserId() userId: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    if (!userId) {
      throw new BadRequestException('user_id missing from token');
    }
    return firstValueFrom(
      this.wheelService.send({ cmd: 'wheel.history' }, { userId, skip, take }),
    );
  }

  // ============== HEALTH CHECK ==============

  @Get('health')
  @ApiOperation({ summary: 'Health check endpoint' })
  @ApiResponse({ status: 200, description: 'Service is healthy' })
  health() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }
}
