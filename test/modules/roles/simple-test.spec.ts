import { Test, TestingModule } from '@nestjs/testing';

describe('Simple Test', () => {
  it('should pass a basic test', () => {
    expect(1 + 1).toBe(2);
  });

  it('should handle async operations', async () => {
    const result = await Promise.resolve('test');
    expect(result).toBe('test');
  });
});

describe('NestJS Module Test', () => {
  let module: TestingModule;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      providers: [],
    }).compile();
  });

  it('should create a module', () => {
    expect(module).toBeDefined();
  });
}); 