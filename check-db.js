const { DataSource } = require('typeorm');
const path = require('path');

const dataSource = new DataSource({
  type: 'postgres',
  host: 'localhost',
  port: 5432,
  username: 'postgres',
  password: '',
  database: 'nebula_lms',
  entities: [path.join(__dirname, 'src/**/*.entity{.ts,.js}')],
  synchronize: false,
});

async function checkDatabase() {
  try {
    await dataSource.initialize();
    console.log('✅ Database connected successfully');

    // Check scorm_quiz_attempts table
    const scormAttempts = await dataSource.query('SELECT COUNT(*) as count FROM scorm_quiz_attempts');
    console.log('📊 Total SCORM quiz attempts:', scormAttempts[0].count);

    // Get recent attempts
    const recentAttempts = await dataSource.query(`
      SELECT 
        "attemptId", 
        "courseId", 
        "userId", 
        "quizTitle", 
        "status", 
        "score", 
        "passed", 
        "attemptNumber",
        "startedAt",
        "completedAt"
      FROM scorm_quiz_attempts 
      ORDER BY "createdAt" DESC 
      LIMIT 5
    `);

    console.log('\n📋 Recent SCORM Quiz Attempts:');
    recentAttempts.forEach((attempt, index) => {
      console.log(`${index + 1}. Attempt ID: ${attempt.attemptId}`);
      console.log(`   Quiz: ${attempt.quizTitle}`);
      console.log(`   Status: ${attempt.status}`);
      console.log(`   Score: ${attempt.score || 'N/A'}`);
      console.log(`   Passed: ${attempt.passed || 'N/A'}`);
      console.log(`   Attempt #: ${attempt.attemptNumber}`);
      console.log(`   Started: ${attempt.startedAt}`);
      console.log(`   Completed: ${attempt.completedAt || 'N/A'}`);
      console.log('');
    });

    // Check course_quizzes table
    const courseQuizzes = await dataSource.query('SELECT COUNT(*) as count FROM course_quizzes');
    console.log('📊 Total course quizzes:', courseQuizzes[0].count);

    // Check course_quiz_attempts table
    const courseQuizAttempts = await dataSource.query('SELECT COUNT(*) as count FROM course_quiz_attempts');
    console.log('📊 Total course quiz attempts:', courseQuizAttempts[0].count);

    await dataSource.destroy();
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

checkDatabase(); 