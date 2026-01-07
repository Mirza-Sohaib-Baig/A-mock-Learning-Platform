import { BadRequestException } from '@nestjs/common';

/**
 * Validates assignment structure including marks validation
 */
export class AssignmentValidator {
  /**
   * Validates that requirement marks sum to totalMarks
   * @param assignmentContent - The assignment content object
   * @throws BadRequestException if validation fails
   */
  static validateAssignmentMarks(assignmentContent: any): void {
    // Check if assignment has totalMarks (or overallMarks as fallback)
    const totalMarks = assignmentContent.totalMarks ?? assignmentContent.overallMarks;

    if (totalMarks === undefined || totalMarks === null) {
      throw new BadRequestException(
        "Assignment is missing required 'totalMarks' field",
      );
    }

    // Validate totalMarks is a number
    if (typeof totalMarks !== 'number') {
      throw new BadRequestException(
        "Assignment 'totalMarks' must be a number",
      );
    }

    // Validate totalMarks is non-negative (0 is allowed)
    if (totalMarks < 0) {
      throw new BadRequestException(
        "Assignment 'totalMarks' must be a non-negative number",
      );
    }

    // Check if requirements exist
    if (!assignmentContent.requirements || !Array.isArray(assignmentContent.requirements)) {
      throw new BadRequestException(
        "Assignment is missing required 'requirements' array",
      );
    }

    // Validate each requirement has marks
    let sumOfRequirementMarks = 0;
    for (let i = 0; i < assignmentContent.requirements.length; i++) {
      const requirement = assignmentContent.requirements[i];
      const requirementId = requirement.id || `requirement-${i + 1}`;

      // Check if requirement has marks field
      if (requirement.marks === undefined || requirement.marks === null) {
        throw new BadRequestException(
          `Requirement '${requirementId}' is missing required 'marks' field`,
        );
      }

      // Validate marks is a number
      if (typeof requirement.marks !== 'number') {
        throw new BadRequestException(
          `Requirement '${requirementId}' marks must be a number`,
        );
      }

      // Validate marks is non-negative (0 is allowed)
      if (requirement.marks < 0) {
        throw new BadRequestException(
          `Requirement '${requirementId}' marks must be a non-negative number`,
        );
      }

      sumOfRequirementMarks += requirement.marks;
    }

    // Validate that sum of requirement marks equals totalMarks
    if (Math.abs(sumOfRequirementMarks - totalMarks) > 0.01) {
      // Using 0.01 tolerance for floating point comparison
      throw new BadRequestException(
        `Assignment marks validation failed: Sum of requirement marks (${sumOfRequirementMarks}) does not equal totalMarks (${totalMarks})`,
      );
    }
  }

  /**
   * Validates overall assignment structure
   * @param assignmentContent - The assignment content object
   * @throws BadRequestException if validation fails
   */
  static validateAssignmentStructure(assignmentContent: any): void {
    // Check if assignment has type
    if (!assignmentContent.type || assignmentContent.type !== 'assignment') {
      throw new BadRequestException(
        "Assignment content must have type 'assignment'",
      );
    }

    // Validate marks
    this.validateAssignmentMarks(assignmentContent);
  }
}



