// Test script to verify multiple correct answers functionality
// This script demonstrates how to use the API with multiple correct answers

const testPayload = {
  "questionText": "Which of the following are valid JavaScript variable declarations?",
  "questionType": "multiple_choice",
  "difficultyLevel": "easy",
  "order": 1,
  "options": {
    "A": "var x = 5;",
    "B": "let x = 5;",
    "C": "const x = 5;",
    "D": "x = 5;"
  },
  "correctAnswer": {
    "answer": ["B", "C"],
    "explanation": "Both let and const are valid ES6 declarations"
  },
  "explanation": "let and const are the modern ways to declare variables",
  "isRequired": true
};

console.log('Test payload for multiple correct answers:');
console.log(JSON.stringify(testPayload, null, 2));

console.log('\nThis payload will now work correctly with the updated API!');
console.log('The grading logic will properly handle multiple correct answers.');

// Example of how the grading logic works:
function testGradingLogic() {
  const question = {
    questionType: 'multiple_choice',
    correctAnswer: { answer: ['B', 'C'] }
  };

  // Test cases
  const testCases = [
    { userAnswer: ['B', 'C'], expected: true, description: 'All correct answers' },
    { userAnswer: ['B'], expected: false, description: 'Only some correct answers' },
    { userAnswer: ['B', 'C', 'A'], expected: false, description: 'Correct + incorrect answers' },
    { userAnswer: ['A', 'D'], expected: false, description: 'Wrong answers' },
    { userAnswer: 'B', expected: false, description: 'Single answer when multiple required' }
  ];

  console.log('\nGrading logic test results:');
  testCases.forEach(testCase => {
    const result = checkAnswer(question, testCase.userAnswer);
    const status = result === testCase.expected ? '✅ PASS' : '❌ FAIL';
    console.log(`${status} ${testCase.description}: ${result}`);
  });
}

function checkAnswer(question, userAnswer) {
  if (!userAnswer || !question.correctAnswer) return false;

  let correctAnswer = question.correctAnswer;
  if (typeof correctAnswer === 'object' && correctAnswer.answer !== undefined) {
    correctAnswer = correctAnswer.answer;
  }

  if (question.questionType === 'multiple_choice') {
    if (Array.isArray(correctAnswer)) {
      const userAnswers = Array.isArray(userAnswer) ? userAnswer : [userAnswer];
      return correctAnswer.length === userAnswers.length &&
             correctAnswer.every(ans => userAnswers.includes(ans)) &&
             userAnswers.every(ans => correctAnswer.includes(ans));
    }
    return String(userAnswer).trim() === String(correctAnswer).trim();
  }
  return false;
}

testGradingLogic();
