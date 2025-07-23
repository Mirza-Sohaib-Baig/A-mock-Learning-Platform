#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

console.log('🧪 Stellar LMS Backend - Unit Test Suite Runner');
console.log('===============================================\n');

// Test files to run (relative to test folder) - only unit tests
const testFiles = [
  'modules/auth/auth.controller.spec.ts',
  'modules/users/users.controller.spec.ts',
  'modules/users/users.service.spec.ts',
  'modules/users/user-utils.service.spec.ts'
];

// Colors for output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

let passedTests = 0;
let failedTests = 0;
let totalTests = 0;

function runTest(testFile) {
  return new Promise((resolve, reject) => {
    console.log(`${colors.blue}📋 Running: ${testFile}${colors.reset}`);
    
    const testProcess = spawn('npx', [
      'jest', 
      testFile, 
      '--config', 'jest-unit-only.json',
      '--verbose',
      '--no-cache'
    ], {
      stdio: ['pipe', 'pipe', 'pipe'],
      shell: true,
      cwd: __dirname // Run from test directory
    });

    let output = '';
    let errorOutput = '';

    testProcess.stdout.on('data', (data) => {
      output += data.toString();
    });

    testProcess.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });

    testProcess.on('close', (code) => {
      if (code === 0) {
        console.log(`${colors.green}✅ PASSED: ${testFile}${colors.reset}\n`);
        passedTests++;
        resolve();
      } else {
        console.log(`${colors.red}❌ FAILED: ${testFile}${colors.reset}`);
        if (errorOutput) {
          console.log(`${colors.yellow}Error Output:${colors.reset}`);
          console.log(errorOutput);
        }
        if (output) {
          console.log(`${colors.yellow}Standard Output:${colors.reset}`);
          console.log(output);
        }
        console.log('');
        failedTests++;
        reject(new Error(`Test failed with code ${code}`));
      }
    });
  });
}

async function runAllTests() {
  console.log(`${colors.bold}Starting unit test execution from test folder...${colors.reset}\n`);
  
  const startTime = Date.now();
  
  for (const testFile of testFiles) {
    totalTests++;
    try {
      await runTest(testFile);
    } catch (error) {
      console.log(`${colors.red}Test execution failed for ${testFile}${colors.reset}`);
    }
  }
  
  const endTime = Date.now();
  const duration = (endTime - startTime) / 1000;
  
  console.log(`${colors.bold}📊 Test Summary:${colors.reset}`);
  console.log(`${colors.blue}Total Tests: ${totalTests}${colors.reset}`);
  console.log(`${colors.green}Passed: ${passedTests}${colors.reset}`);
  console.log(`${colors.red}Failed: ${failedTests}${colors.reset}`);
  console.log(`${colors.yellow}Duration: ${duration.toFixed(2)}s${colors.reset}`);
  
  if (failedTests === 0) {
    console.log(`\n${colors.green}${colors.bold}🎉 All unit tests passed successfully!${colors.reset}`);
    process.exit(0);
  } else {
    console.log(`\n${colors.red}${colors.bold}💥 Some tests failed. Please check the output above.${colors.reset}`);
    process.exit(1);
  }
}

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n\n⚠️  Test execution interrupted by user');
  process.exit(1);
});

process.on('SIGTERM', () => {
  console.log('\n\n⚠️  Test execution terminated');
  process.exit(1);
});

// Run the tests
runAllTests().catch((error) => {
  console.error(`${colors.red}Unexpected error:${colors.reset}`, error);
  process.exit(1);
}); 