require('dotenv').config();
const sgMail = require('@sendgrid/mail');

// Get API key from environment
const apiKey = process.env.SENDGRID_API_KEY;
const fromEmail = process.env.SENDGRID_FROM_EMAIL;

console.log('=== SendGrid API Key Test ===');
console.log('API Key exists:', !!apiKey);
console.log('API Key starts with SG.:', apiKey ? apiKey.startsWith('SG.') : false);
console.log('API Key length:', apiKey ? apiKey.length : 0);
console.log('From Email:', fromEmail);

if (!apiKey) {
    console.error('❌ SENDGRID_API_KEY not found in .env file');
    process.exit(1);
}

if (!apiKey.startsWith('SG.')) {
    console.error('❌ API Key should start with SG.');
    process.exit(1);
}

// Set API key
sgMail.setApiKey(apiKey);

// Test with a different from email if the original one is not verified
const testFromEmail = fromEmail || 'noreply@yourcompany.com';

// Test email
const testMsg = {
    to: 'test@example.com',
    from: testFromEmail,
    subject: 'SendGrid Test Email',
    text: 'This is a test email to verify SendGrid API key is working.',
    html: '<p>This is a test email to verify SendGrid API key is working.</p>',
};

console.log('\n=== Testing SendGrid Connection ===');
console.log('Using from email:', testFromEmail);

sgMail.send(testMsg)
    .then(() => {
        console.log('✅ SendGrid API key is working!');
        console.log('✅ Email would be sent successfully');
    })
    .catch((error) => {
        console.error('❌ SendGrid API key test failed:');
        console.error('Error:', error.message);
        if (error.response) {
            console.error('Response body:', error.response.body);
        }
        
        // If it's a sender verification issue, provide helpful guidance
        if (error.message === 'Forbidden' && error.response?.body?.errors?.[0]?.message?.includes('verified Sender Identity')) {
            console.log('\n🔧 SOLUTION:');
            console.log('1. Go to SendGrid Dashboard → Settings → Sender Authentication');
            console.log('2. Click "Verify a Single Sender"');
            console.log('3. Add and verify your email address');
            console.log('4. Or update your .env file with a verified email address');
        }
    }); 