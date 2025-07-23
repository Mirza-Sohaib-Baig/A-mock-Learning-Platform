import { Test, TestingModule } from '@nestjs/testing';
import { UserUtilsService } from '../../../src/modules/users/services/user-utils.service';

describe('UserUtilsService', () => {
  let service: UserUtilsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [UserUtilsService],
    }).compile();

    service = module.get<UserUtilsService>(UserUtilsService);
  });

  describe('splitFullName', () => {
    it('should split full name with first and last name', () => {
      const fullName = 'John Doe';
      const result = service.splitFullName(fullName);

      expect(result).toEqual({
        firstName: 'John',
        lastName: 'Doe',
      });
    });

    it('should handle single name', () => {
      const fullName = 'John';
      const result = service.splitFullName(fullName);

      expect(result).toEqual({
        firstName: 'John',
        lastName: '',
      });
    });

    it('should handle multiple names', () => {
      const fullName = 'John Michael Doe';
      const result = service.splitFullName(fullName);

      expect(result).toEqual({
        firstName: 'John',
        lastName: 'Michael Doe',
      });
    });

    it('should handle empty string', () => {
      const fullName = '';
      const result = service.splitFullName(fullName);

      expect(result).toEqual({
        firstName: '',
        lastName: '',
      });
    });

    it('should handle whitespace-only string', () => {
      const fullName = '   ';
      const result = service.splitFullName(fullName);

      expect(result).toEqual({
        firstName: '',
        lastName: '',
      });
    });
  });

  describe('generateUsername', () => {
    it('should generate username with underscore', () => {
      const firstName = 'John';
      const lastName = 'Doe';
      const result = service.generateUsername(firstName, lastName);

      expect(result).toBe('john_doe');
    });

    it('should handle single name', () => {
      const firstName = 'John';
      const lastName = '';
      const result = service.generateUsername(firstName, lastName);

      expect(result).toBe('john_');
    });

    it('should handle special characters', () => {
      const firstName = 'Jean-Pierre';
      const lastName = 'O\'Connor';
      const result = service.generateUsername(firstName, lastName);

      // Should handle special characters appropriately
      expect(result).toBe('jeanpierre_oconnor');
    });

    it('should convert to lowercase', () => {
      const firstName = 'JOHN';
      const lastName = 'DOE';
      const result = service.generateUsername(firstName, lastName);

      expect(result).toBe('john_doe');
    });
  });

  describe('generatePassword', () => {
    it('should generate password with required length', () => {
      const password = service.generatePassword();

      expect(password).toHaveLength(12);
    });

    it('should generate different passwords', () => {
      const password1 = service.generatePassword();
      const password2 = service.generatePassword();

      expect(password1).not.toBe(password2);
    });

    it('should contain at least one uppercase letter', () => {
      const password = service.generatePassword();

      expect(password).toMatch(/[A-Z]/);
    });

    it('should contain at least one lowercase letter', () => {
      const password = service.generatePassword();

      expect(password).toMatch(/[a-z]/);
    });

    it('should contain at least one number', () => {
      const password = service.generatePassword();

      expect(password).toMatch(/[0-9]/);
    });

    it('should contain at least one special character', () => {
      const password = service.generatePassword();

      expect(password).toMatch(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/);
    });

    it('should generate multiple passwords with different patterns', () => {
      const passwords = Array.from({ length: 10 }, () => service.generatePassword());

      // All passwords should be unique
      const uniquePasswords = new Set(passwords);
      expect(uniquePasswords.size).toBe(10);

      // All passwords should meet the requirements
      passwords.forEach(password => {
        expect(password).toHaveLength(12);
        expect(password).toMatch(/[A-Z]/);
        expect(password).toMatch(/[a-z]/);
        expect(password).toMatch(/[0-9]/);
        expect(password).toMatch(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/);
      });
    });
  });
}); 