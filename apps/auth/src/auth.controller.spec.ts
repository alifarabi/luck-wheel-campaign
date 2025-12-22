import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './presentation/auth.controller';
import { RegisterUserCommandHandler } from './application/commands/register-user.command';

describe('AuthController (presentation)', () => {
  let controller: AuthController;
  let mockRegisterHandler: Partial<RegisterUserCommandHandler>;

  beforeEach(async () => {
    mockRegisterHandler = {
      execute: jest.fn().mockResolvedValue({ id: 'id-1', phoneNumber: '09123456789', createdAt: new Date() }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: RegisterUserCommandHandler, useValue: mockRegisterHandler },
        { provide: 'LoginUserQueryHandler', useValue: {} },
        { provide: 'ValidateTokenQueryHandler', useValue: {} },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('registers a user and returns a success message', async () => {
    const dto = { phoneNumber: '09123456789', password: 'SecurePass123!', referralCode: undefined };

    const res = await controller.register(dto as any);

    expect(res).toHaveProperty('user');
    expect(res.user).toHaveProperty('id');
    expect(res).toHaveProperty('message', 'User registered successfully');
    expect((mockRegisterHandler.execute as jest.Mock).mock.calls.length).toBe(1);
  });
});
