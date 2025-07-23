import { Injectable } from '@nestjs/common';

@Injectable()
export class UserUtilsService {
    
    /**
     * Generate a username from first and last name
     * Uses underscore (_) as separator by default, falls back to dot (.) if underscore exists
     */
    generateUsername(firstName: string, lastName: string): string {
        // Clean and normalize names
        const cleanFirstName = this.cleanName(firstName);
        const cleanLastName = this.cleanName(lastName);
        
        // Try underscore first
        let username = `${cleanFirstName}_${cleanLastName}`;
        
        // If underscore already exists in either name, use dot instead
        if (cleanFirstName.includes('_') || cleanLastName.includes('_')) {
            username = `${cleanFirstName}.${cleanLastName}`;
        }
        
        return username.toLowerCase();
    }
    
    /**
     * Generate a random password with specified length
     * Includes uppercase, lowercase, numbers, and special characters
     */
    generatePassword(length: number = 12): string {
        const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        const lowercase = 'abcdefghijklmnopqrstuvwxyz';
        const numbers = '0123456789';
        const symbols = '!@#$%^&*()_+-=[]{}|;:,.<>?';
        
        const allChars = uppercase + lowercase + numbers + symbols;
        
        let password = '';
        
        // Ensure at least one character from each category
        password += uppercase[Math.floor(Math.random() * uppercase.length)];
        password += lowercase[Math.floor(Math.random() * lowercase.length)];
        password += numbers[Math.floor(Math.random() * numbers.length)];
        password += symbols[Math.floor(Math.random() * symbols.length)];
        
        // Fill the rest with random characters
        for (let i = 4; i < length; i++) {
            password += allChars[Math.floor(Math.random() * allChars.length)];
        }
        
        // Shuffle the password
        return this.shuffleString(password);
    }
    
    /**
     * Split full name into first and last name
     * Handles multiple spaces and edge cases
     */
    splitFullName(fullName: string): { firstName: string; lastName: string } {
        const trimmedName = fullName.trim();
        const nameParts = trimmedName.split(/\s+/).filter(part => part.length > 0);
        
        if (nameParts.length === 0) {
            return { firstName: '', lastName: '' };
        }
        
        if (nameParts.length === 1) {
            return { firstName: nameParts[0], lastName: '' };
        }
        
        // Take the first part as firstName and the rest as lastName
        const firstName = nameParts[0];
        const lastName = nameParts.slice(1).join(' ');
        
        return { firstName, lastName };
    }
    
    /**
     * Clean name by removing special characters and extra spaces
     */
    private cleanName(name: string): string {
        return name
            .trim()
            .replace(/[^a-zA-Z0-9\s]/g, '') // Remove special characters except spaces
            .replace(/\s+/g, ' ') // Replace multiple spaces with single space
            .replace(/\s/g, ''); // Remove all spaces
    }
    
    /**
     * Shuffle a string randomly
     */
    private shuffleString(str: string): string {
        const array = str.split('');
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array.join('');
    }
} 